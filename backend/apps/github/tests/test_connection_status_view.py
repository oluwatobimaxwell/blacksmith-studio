"""HTTP-layer tests for `GET /api/github/connection/status/`.

The view's job is parameter routing + service dispatch. The service
itself is exercised in `test_project_github_status_service.py`; here
we only verify contract behaviour at the HTTP boundary.
"""

from __future__ import annotations

from unittest import mock

from rest_framework.test import APITestCase

from apps.github.services.project_github_status import (
    AppLayer,
    OAuthLayer,
    ProjectGithubStatus,
    RepoLayer,
    StatusReason,
)

from apps.github.tests._factories import make_project, make_user

_URL = '/api/github/connection/status/'


def _user_status(reason: str = StatusReason.OK) -> ProjectGithubStatus:
    return ProjectGithubStatus(
        is_connected=(reason == StatusReason.OK),
        reason=reason,
        oauth=OAuthLayer(
            connected=(reason == StatusReason.OK),
            username='octocat',
            avatar_url='https://avatars/octocat.png',
        ),
    )


def _project_status(reason: str = StatusReason.OK) -> ProjectGithubStatus:
    return ProjectGithubStatus(
        is_connected=(reason == StatusReason.OK),
        reason=reason,
        oauth=OAuthLayer(connected=True, username='octocat', avatar_url=''),
        app=AppLayer(installed=True, installation_id=42),
        repo=RepoLayer(
            linked=True,
            full_name='octo/repo',
            accessible=True,
        ),
    )


class ConnectionStatusViewTests(APITestCase):
    def setUp(self) -> None:
        self.user = make_user(email='apprentice@example.com')
        self.client.force_authenticate(self.user)

    @mock.patch(
        'apps.github.views.oauth.ProjectGithubStatusService.for_user',
        return_value=_user_status(),
    )
    def test_should_return_user_status_without_project_id(
        self, mock_for_user,
    ) -> None:
        response = self.client.get(_URL)
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertTrue(body['is_connected'])
        self.assertEqual(body['reason'], StatusReason.OK)
        self.assertTrue(body['oauth']['connected'])
        # User-only payload omits the project layers.
        self.assertNotIn('app', body)
        self.assertNotIn('repo', body)
        mock_for_user.assert_called_once_with(self.user)

    @mock.patch(
        'apps.github.views.oauth.ProjectGithubStatusService.for_project',
        return_value=_project_status(),
    )
    def test_should_return_project_status_with_project_id(
        self, mock_for_project,
    ) -> None:
        project = make_project(self.user, repo_full_name='octo/repo')
        response = self.client.get(f'{_URL}?project_id={project.id}')
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertTrue(body['is_connected'])
        self.assertEqual(body['reason'], StatusReason.OK)
        self.assertTrue(body['app']['installed'])
        self.assertTrue(body['repo']['accessible'])
        mock_for_project.assert_called_once()
        self.assertEqual(mock_for_project.call_args.args[0].id, project.id)

    def test_should_return_404_when_project_belongs_to_another_user(
        self,
    ) -> None:
        outsider = make_user(email='other@example.com')
        project = make_project(outsider)
        response = self.client.get(f'{_URL}?project_id={project.id}')
        self.assertEqual(response.status_code, 404)

    @mock.patch(
        'apps.github.views.oauth.ProjectGithubStatusService.for_project',
        return_value=_project_status(),
    )
    def test_should_return_project_status_for_a_non_owner_member(
        self, mock_for_project,
    ) -> None:
        from apps.projects.models import ProjectMembership

        owner = make_user(email='owner@example.com')
        project = make_project(owner, repo_full_name='octo/repo')
        ProjectMembership.objects.create(project=project, user=self.user)
        response = self.client.get(f'{_URL}?project_id={project.id}')
        self.assertEqual(response.status_code, 200)
        # OAuth layer should be scoped to the caller, not the owner.
        self.assertEqual(
            mock_for_project.call_args.kwargs['user'], self.user,
        )

    def test_should_return_404_when_project_id_is_unknown(self) -> None:
        response = self.client.get(
            f'{_URL}?project_id=00000000-0000-0000-0000-000000000000',
        )
        self.assertEqual(response.status_code, 404)

    def test_should_return_401_when_unauthenticated(self) -> None:
        self.client.force_authenticate(None)
        response = self.client.get(_URL)
        self.assertIn(response.status_code, (401, 403))
