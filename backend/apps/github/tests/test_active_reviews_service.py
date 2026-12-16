"""`ActiveReviews` — the snapshot the endpoint answers with and the socket sends."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase

from services.developer.review.delivery import ReviewBroadcast
from services.developer.review.delivery.presence import ReviewState

from apps.github.services.active_reviews import ActiveReviews
from apps.github.tests._factories import make_project, make_sprint, make_task, make_user

PRESENCE = 'apps.github.services.active_reviews.ReviewPresence'
TRAIL = 'apps.github.services.active_reviews.ReviewTrail'
BUS = 'apps.realtime_v2.RealtimeBus'


class ActiveReviewsTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='apprentice@example.com')
        self.project = make_project(user=self.user)
        self.task = make_task(make_sprint(self.project))
        self.task.github_pr_number = 8
        self.task.save()
        presence = mock.patch(PRESENCE)
        trail = mock.patch(TRAIL)
        self.presence = presence.start().return_value
        trail.start().return_value.for_keys.return_value = {}
        self.addCleanup(presence.stop)
        self.addCleanup(trail.stop)
        self.presence.for_project.return_value = {8: ReviewState(state='reviewing', since=100.0)}

    def test_should_send_the_whole_set_on_the_projects_channel(self) -> None:
        with mock.patch(BUS) as bus:
            ActiveReviews().publish(self.project.id)

        to, action = bus.code_review.publish.call_args.args
        sent = bus.code_review.publish.call_args.kwargs
        self.assertEqual((to, action), (self.project.id, 'reviews'))
        review, = sent['reviews']
        self.assertEqual((review['pr_number'], review['state'], review['task_id']), (8, 'reviewing', str(self.task.id)))
        self.assertTrue(sent['at'])

    def test_should_name_the_ticket_a_review_belongs_to(self) -> None:
        review, = ActiveReviews().snapshot(self.project.id)['reviews']

        self.assertEqual(review['task_code'], self.task.code)

    def test_should_leave_a_pull_request_no_ticket_owns_unlinked(self) -> None:
        self.presence.for_project.return_value = {99: ReviewState(state='reviewing', since=100.0)}

        review, = ActiveReviews().snapshot(self.project.id)['reviews']

        self.assertEqual((review['task_id'], review['sprint_id'], review['task_code']), (None, None, ''))

    def test_should_not_let_a_failed_send_reach_the_review(self) -> None:
        with mock.patch(BUS) as bus:
            bus.code_review.publish.side_effect = RuntimeError('no layer')
            ActiveReviews().publish(self.project.id)

    def test_should_tell_every_tab_when_a_pass_is_asked_to_stop(self) -> None:
        self.presence.request_cancel.return_value = True

        with mock.patch(BUS) as bus:
            self.assertTrue(ActiveReviews().cancel(self.project.id, 8))

        bus.code_review.publish.assert_called_once()

    def test_should_say_nothing_when_there_was_nothing_to_stop(self) -> None:
        self.presence.request_cancel.return_value = False

        with mock.patch(BUS) as bus:
            self.assertFalse(ActiveReviews().cancel(self.project.id, 8))

        bus.code_review.publish.assert_not_called()

    def test_should_send_the_set_when_a_review_changes(self) -> None:
        with mock.patch(BUS) as bus:
            ReviewBroadcast(project_id=self.project.id).changed()

        self.assertEqual(bus.code_review.publish.call_args.args[1], 'reviews')
