"""HTTP-layer tests for `POST /api/github/projects/{id}/prs/{n}/review`.

The view's only jobs are: auth, project access filter, cheap
precondition gating, resolving the number to the task that owns it,
and enqueue. The review itself is tested in `services.developer`;
here we lock down the contract at the HTTP boundary.
"""

from __future__ import annotations

from unittest import mock

from rest_framework.test import APITestCase

from apps.github.tests._factories import make_project, make_sprint, make_task, make_user


def _url(project_id: str, pr_number: int = 7) -> str:
    return f'/api/github/projects/{project_id}/prs/{pr_number}/review'


@mock.patch('apps.sprints.services.TaskService.trigger_pr_review')
class ReviewRequestViewTests(APITestCase):
    def setUp(self) -> None:
        self.user = make_user(email='apprentice@example.com')
        self.client.force_authenticate(self.user)

    def test_unauthenticated_is_401(
        self, mock_review: mock.MagicMock,
    ) -> None:
        self.client.force_authenticate(None)
        project = make_project(
            user=self.user, repo_full_name='octo/repo',
            github_installation_id=4242,
        )
        r = self.client.post(_url(str(project.id)))
        self.assertEqual(r.status_code, 401)
        mock_review.assert_not_called()

    def test_unknown_project_is_404(
        self, mock_review: mock.MagicMock,
    ) -> None:
        r = self.client.post(
            _url('00000000-0000-0000-0000-000000000000'),
        )
        self.assertEqual(r.status_code, 404)
        mock_review.assert_not_called()

    def test_other_users_project_is_404(
        self, mock_review: mock.MagicMock,
    ) -> None:
        # Owned by a different user — the queryset filter must hide it.
        other = make_user(email='other@example.com')
        project = make_project(
            user=other, repo_full_name='octo/repo',
            github_installation_id=4242,
        )
        r = self.client.post(_url(str(project.id)))
        self.assertEqual(r.status_code, 404)
        mock_review.assert_not_called()

    def test_unlinked_project_is_409(
        self, mock_review: mock.MagicMock,
    ) -> None:
        project = make_project(user=self.user)  # repo_full_name=''
        r = self.client.post(_url(str(project.id)))
        self.assertEqual(r.status_code, 409)
        self.assertIn('not linked', r.json()['detail'])
        mock_review.assert_not_called()

    def test_app_not_installed_is_409(
        self, mock_review: mock.MagicMock,
    ) -> None:
        project = make_project(
            user=self.user, repo_full_name='octo/repo',
            github_installation_id=None,
        )
        r = self.client.post(_url(str(project.id)))
        self.assertEqual(r.status_code, 409)
        self.assertIn('not installed', r.json()['detail'])
        mock_review.assert_not_called()

    def test_pr_no_task_owns_is_409(
        self, mock_review: mock.MagicMock,
    ) -> None:
        # Opened outside the sprint flow. There is no ticket to judge
        # the change against, so there is nothing to review.
        project = make_project(
            user=self.user, repo_full_name='octo/repo',
            github_installation_id=4242,
        )

        r = self.client.post(_url(str(project.id), pr_number=11))

        self.assertEqual(r.status_code, 409)
        self.assertIn('No sprint task', r.json()['detail'])
        mock_review.assert_not_called()

    def test_happy_path_queues_task_and_returns_202(
        self, mock_review: mock.MagicMock,
    ) -> None:
        project = make_project(
            user=self.user, repo_full_name='octo/repo',
            github_installation_id=4242,
        )
        task = make_task(make_sprint(project))
        task.github_pr_number = 11
        task.save(update_fields=['github_pr_number'])

        r = self.client.post(_url(str(project.id), pr_number=11))

        self.assertEqual(r.status_code, 202)
        body = r.json()
        self.assertEqual(body['status'], 'queued')
        self.assertEqual(body['task_id'], str(task.pk))
        self.assertEqual(body['pr_number'], 11)
        mock_review.assert_called_once()
        self.assertEqual(mock_review.call_args.kwargs['task'].pk, task.pk)
