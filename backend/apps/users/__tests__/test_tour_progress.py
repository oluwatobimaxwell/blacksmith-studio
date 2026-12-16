"""Where somebody got to in a guided tour.

The server holds a bookmark and nothing else: the steps and what they
point at are client-side data, so the thing worth pinning here is that
any key works, that writing twice moves the bookmark rather than
leaving two, and that one person's progress is theirs alone.
"""

from __future__ import annotations

from django.test import TestCase
from rest_framework.test import APITestCase

from apps.users.models import CustomUser, UserTourProgress
from apps.users.services import TourProgressService


def _user(email: str = 'ada@example.com') -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name='Ada',
    )


class TourProgressServiceTests(TestCase):
    def setUp(self) -> None:
        self.user = _user()
        self.service = TourProgressService()

    def test_should_record_where_they_are(self) -> None:
        row = self.service.record(
            user=self.user, tour_key='first-day', step_index=1,
        )

        self.assertEqual(row.step_index, 1)
        self.assertIsNone(row.finished_at)
        self.assertFalse(row.is_done)

    def test_should_move_the_bookmark_rather_than_leave_two(self) -> None:
        """The client writes on every step. Appending would make a
        three-step tour three rows and "have they seen it" a scan."""
        self.service.record(user=self.user, tour_key='first-day', step_index=0)
        self.service.record(user=self.user, tour_key='first-day', step_index=2)

        rows = UserTourProgress.objects.filter(user=self.user)
        self.assertEqual(rows.count(), 1)
        self.assertEqual(rows.first().step_index, 2)

    def test_should_keep_finishing_and_skipping_apart(self) -> None:
        """Both mean "do not show it again" and only one of them means
        they read it. A tour nobody finishes is worth knowing about."""
        finished = self.service.record(
            user=self.user, tour_key='first-day', step_index=2,
            ending='finished',
        )
        skipped = self.service.record(
            user=self.user, tour_key='first-task', step_index=0,
            ending='skipped',
        )

        self.assertIsNotNone(finished.finished_at)
        self.assertIsNone(finished.skipped_at)
        self.assertIsNone(skipped.finished_at)
        self.assertIsNotNone(skipped.skipped_at)
        self.assertTrue(finished.is_done)
        self.assertTrue(skipped.is_done)

    def test_should_take_any_key_without_being_taught_it(self) -> None:
        """Tours ship as client data. A server that has to know each
        key first refuses progress for a tour already on screen."""
        row = self.service.record(
            user=self.user, tour_key='a-tour-nobody-declared-here',
            step_index=0,
        )

        self.assertEqual(row.tour_key, 'a-tour-nobody-declared-here')

    def test_should_forget_it_when_asked_to_start_again(self) -> None:
        self.service.record(
            user=self.user, tour_key='first-day', step_index=2,
            ending='finished',
        )

        self.service.reset(user=self.user, tour_key='first-day')

        self.assertFalse(
            UserTourProgress.objects.filter(user=self.user).exists(),
        )


class TourProgressViewTests(APITestCase):
    def setUp(self) -> None:
        self.user = _user()
        self.client.force_authenticate(self.user)

    def test_should_list_nothing_for_somebody_new(self) -> None:
        response = self.client.get('/api/tours/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), [])

    def test_should_write_and_read_back_a_bookmark(self) -> None:
        put = self.client.put(
            '/api/tours/first-day/', {'step_index': 1}, format='json',
        )

        self.assertEqual(put.status_code, 200)
        self.assertEqual(put.json()['step_index'], 1)
        self.assertFalse(put.json()['is_done'])

        listed = self.client.get('/api/tours/').json()
        self.assertEqual(len(listed), 1)
        self.assertEqual(listed[0]['tour_key'], 'first-day')

    def test_should_accept_a_hyphenated_key(self) -> None:
        """The default lookup regex stops at a hyphen, and every key
        we have is a slug."""
        response = self.client.put(
            '/api/tours/first-task/', {'step_index': 0}, format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['tour_key'], 'first-task')

    def test_should_finish_in_the_same_write_as_the_last_step(self) -> None:
        response = self.client.put(
            '/api/tours/first-day/',
            {'step_index': 2, 'ending': 'finished'},
            format='json',
        )

        self.assertTrue(response.json()['is_done'])
        self.assertIsNotNone(response.json()['finished_at'])

    def test_should_forget_it_on_delete(self) -> None:
        self.client.put(
            '/api/tours/first-day/', {'step_index': 2}, format='json',
        )

        response = self.client.delete('/api/tours/first-day/')

        self.assertEqual(response.status_code, 204)
        self.assertEqual(self.client.get('/api/tours/').json(), [])

    def test_should_keep_one_persons_progress_to_themselves(self) -> None:
        self.client.put(
            '/api/tours/first-day/', {'step_index': 2}, format='json',
        )
        self.client.force_authenticate(_user(email='grace@example.com'))

        self.assertEqual(self.client.get('/api/tours/').json(), [])

    def test_should_refuse_an_anonymous_caller(self) -> None:
        self.client.force_authenticate(None)

        self.assertEqual(self.client.get('/api/tours/').status_code, 401)
