"""HTTP-layer tests for the active-reviews endpoints.

`GET  …/active-reviews` — auth + project ownership + snapshot fetch
from the presence hash + bulk task-id lookup.
`POST …/active-reviews/{pr}/cancel` — the same boundary, and the
request relayed to the presence hash.

The hash itself is exercised in `services.developer.review`; the Task
model is real (no mocks for the lookup) because verifying the SQL-side
join is the whole point of this endpoint.
"""

from __future__ import annotations

from unittest import mock

from rest_framework.test import APITestCase

from services.developer.progress import TrailStep
from services.developer.review.delivery.presence import ReviewState

from apps.github.tests._factories import make_project, make_sprint, make_task, make_user


def _url(project_id: str) -> str:
    return f'/api/github/projects/{project_id}/active-reviews'


def _cancel_url(project_id: str, pr_number: int) -> str:
    return (
        f'/api/github/projects/{project_id}/active-reviews/'
        f'{pr_number}/cancel'
    )


def _state(state: str, *, since: float = 0.0) -> ReviewState:
    return ReviewState(state=state, since=since)


@mock.patch('apps.github.services.active_reviews.ReviewTrail')
@mock.patch('apps.github.services.active_reviews.ReviewPresence')
class ActiveReviewsViewTests(APITestCase):
    def setUp(self) -> None:
        self.user = make_user(email='apprentice@example.com')
        self.client.force_authenticate(self.user)

    def test_unauthenticated_is_401(
        self,
        mock_presence_cls: mock.MagicMock,
        mock_trail_cls: mock.MagicMock,
    ) -> None:
        self.client.force_authenticate(None)
        project = make_project(user=self.user)
        r = self.client.get(_url(str(project.id)))
        self.assertEqual(r.status_code, 401)

    def test_unknown_project_is_404(
        self,
        mock_presence_cls: mock.MagicMock,
        mock_trail_cls: mock.MagicMock,
    ) -> None:
        r = self.client.get(_url('00000000-0000-0000-0000-000000000000'))
        self.assertEqual(r.status_code, 404)

    def test_other_users_project_is_404(
        self,
        mock_presence_cls: mock.MagicMock,
        mock_trail_cls: mock.MagicMock,
    ) -> None:
        # Owned by a different user — the queryset filter must hide it,
        # same boundary as the manual-trigger view.
        other = make_user(email='other@example.com')
        project = make_project(user=other)
        r = self.client.get(_url(str(project.id)))
        self.assertEqual(r.status_code, 404)

    def test_empty_snapshot(
        self,
        mock_presence_cls: mock.MagicMock,
        mock_trail_cls: mock.MagicMock,
    ) -> None:
        mock_presence_cls.return_value.for_project.return_value = {}
        project = make_project(user=self.user)

        r = self.client.get(_url(str(project.id)))

        self.assertEqual(r.status_code, 200)
        body = r.json()
        self.assertEqual((body['project_id'], body['reviews']), (str(project.id), []))
        # When it was true, so a client can tell it from the socket's copy.
        self.assertTrue(body['at'])

    def test_snapshot_with_linked_task(
        self,
        mock_presence_cls: mock.MagicMock,
        mock_trail_cls: mock.MagicMock,
    ) -> None:
        project = make_project(user=self.user)
        sprint = make_sprint(project)
        linked = make_task(sprint, code='TXN-001')
        linked.github_pr_number = 11
        linked.save(update_fields=['github_pr_number'])

        mock_presence_cls.return_value.for_project.return_value = {
            11: _state('reviewing', since=1_700_000_000.0),
        }
        mock_trail_cls.return_value.for_keys.return_value = {
            11: [TrailStep(seq=1, line='reading `api/views.py`')],
        }

        r = self.client.get(_url(str(project.id)))

        self.assertEqual(r.status_code, 200)
        body = r.json()
        self.assertEqual(body['project_id'], str(project.id))
        self.assertEqual(len(body['reviews']), 1)
        # `sprint_id` is what lets the FE banner deep-link straight to
        # the task page (the route requires both ids) without an
        # extra round-trip per banner row.
        self.assertEqual(body['reviews'][0], {
            'state': 'reviewing',
            'since': 1_700_000_000.0,
            'pr_number': 11,
            'task_id': str(linked.id),
            'sprint_id': str(sprint.id),
            'task_code': linked.code,
            'steps': [{'seq': 1, 'line': 'reading `api/views.py`', 'kind': 'step', 'at': None, 'ref': ''}],
        })

    def test_snapshot_with_pr_not_linked_to_any_task(
        self,
        mock_presence_cls: mock.MagicMock,
        mock_trail_cls: mock.MagicMock,
    ) -> None:
        # Reviewing a PR not yet linked to a sprint task is a real
        # scenario (apprentice opens an ad-hoc PR outside the sprint
        # board). The banner still shows, just without a task_id /
        # sprint_id — FE falls back to the PR URL.
        project = make_project(user=self.user)
        mock_presence_cls.return_value.for_project.return_value = {
            99: _state('queued'),
        }

        r = self.client.get(_url(str(project.id)))

        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()['reviews'], [
            {'pr_number': 99, 'task_id': None, 'sprint_id': None, 'task_code': '',
             'state': 'queued', 'since': None, 'steps': []},
        ])

    def test_snapshot_preserves_registry_order(
        self,
        mock_presence_cls: mock.MagicMock,
        mock_trail_cls: mock.MagicMock,
    ) -> None:
        # The registry returns sorted PRs; the view doesn't re-sort
        # so the contract stays "ascending PR number order". Lock it.
        project = make_project(user=self.user)
        mock_presence_cls.return_value.for_project.return_value = {
            3: _state('queued'),
            8: _state('reviewing'),
            17: _state('queued'),
        }

        r = self.client.get(_url(str(project.id)))

        prs = [entry['pr_number'] for entry in r.json()['reviews']]
        self.assertEqual(prs, [3, 8, 17])


@mock.patch('apps.github.services.active_reviews.ReviewTrail')
@mock.patch('apps.github.services.active_reviews.ReviewPresence')
class CancelActiveReviewViewTests(APITestCase):
    """Cancelling is a request, not a kill — the view's whole job is
    to relay it behind the same boundary the snapshot uses."""

    def setUp(self) -> None:
        self.user = make_user(email='apprentice@example.com')
        self.client.force_authenticate(self.user)

    def test_unauthenticated_is_401(
        self,
        mock_presence_cls: mock.MagicMock,
        mock_trail_cls: mock.MagicMock,
    ) -> None:
        self.client.force_authenticate(None)
        project = make_project(user=self.user)

        r = self.client.post(_cancel_url(str(project.id), 11))

        self.assertEqual(r.status_code, 401)

    def test_other_users_project_is_404(
        self,
        mock_presence_cls: mock.MagicMock,
        mock_trail_cls: mock.MagicMock,
    ) -> None:
        other = make_user(email='other@example.com')
        project = make_project(user=other)

        r = self.client.post(_cancel_url(str(project.id), 11))

        self.assertEqual(r.status_code, 404)
        mock_presence_cls.return_value.request_cancel.assert_not_called()

    def test_should_ask_the_registry_to_stop_the_pass(
        self,
        mock_presence_cls: mock.MagicMock,
        mock_trail_cls: mock.MagicMock,
    ) -> None:
        project = make_project(user=self.user)
        mock_presence_cls.return_value.request_cancel.return_value = True
        mock_presence_cls.return_value.for_project.return_value = {}

        r = self.client.post(_cancel_url(str(project.id), 11))

        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.json()['cancelled'])
        mock_presence_cls.return_value.request_cancel.assert_called_once_with(
            project.id, 11,
        )

    def test_should_answer_200_when_the_review_already_finished(
        self,
        mock_presence_cls: mock.MagicMock,
        mock_trail_cls: mock.MagicMock,
    ) -> None:
        """The reader pressed a button on something that was true a
        moment ago. The snapshot in the response says what is true
        now."""
        project = make_project(user=self.user)
        mock_presence_cls.return_value.request_cancel.return_value = False
        mock_presence_cls.return_value.for_project.return_value = {}

        r = self.client.post(_cancel_url(str(project.id), 11))

        self.assertEqual(r.status_code, 200)
        self.assertFalse(r.json()['cancelled'])
        self.assertEqual(r.json()['reviews'], [])

    def test_should_return_the_fresh_snapshot(
        self,
        mock_presence_cls: mock.MagicMock,
        mock_trail_cls: mock.MagicMock,
    ) -> None:
        """One shape in, one shape out — the client re-renders from
        the same thing it started from."""
        project = make_project(user=self.user)
        mock_presence_cls.return_value.request_cancel.return_value = True
        mock_presence_cls.return_value.for_project.return_value = {
            11: _state('cancelled', since=1_700_000_000.0),
        }

        r = self.client.post(_cancel_url(str(project.id), 11))

        self.assertEqual(r.json()['reviews'], [
            {'pr_number': 11, 'task_id': None, 'sprint_id': None, 'task_code': '',
             'state': 'cancelled', 'since': 1_700_000_000.0, 'steps': []},
        ])
