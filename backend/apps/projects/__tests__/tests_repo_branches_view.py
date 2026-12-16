from __future__ import annotations

from unittest.mock import MagicMock, patch

from rest_framework.test import APITestCase

from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.users.models import CustomUser
from clients.github import (
    GithubBranchInfo,
    GithubForbiddenError,
    GithubNotFoundError,
)


def _seed(repo_full_name='octo/repo', installation_id=42):
    user = CustomUser.objects.create_user(
        email='owner@example.com', password='x', first_name='O',
    )
    project = Project.objects.create(
        user=user, name='Atlas',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
        repo_full_name=repo_full_name,
        github_installation_id=installation_id,
    )
    return user, project


class ProjectBranchesEndpointTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed()
        self.client.force_authenticate(user=self.user)

    def _get(self):
        return self.client.get(f'/api/projects/{self.project.id}/branches/')

    def _patch_service(self, service_stub):
        return patch(
            'apps.projects.views.project.ProjectBranchService',
            return_value=service_stub,
        )

    def test_returns_serialized_branches(self) -> None:
        stub = MagicMock()
        stub.list_branches.return_value = [
            GithubBranchInfo(
                name='main', commit_sha='abc',
                is_default=True, is_protected=True,
            ),
            GithubBranchInfo(
                name='dev', commit_sha='ddd',
                is_default=False, is_protected=False,
            ),
        ]
        with self._patch_service(stub):
            r = self._get()
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(len(r.data), 2)
        self.assertEqual(r.data[0]['name'], 'main')
        self.assertTrue(r.data[0]['is_default'])
        self.assertTrue(r.data[0]['is_protected'])
        self.assertEqual(r.data[1]['name'], 'dev')

    def test_400_no_github_when_project_not_connected(self) -> None:
        from apps.github.services.task_branch_service import GithubNotConfigured

        stub = MagicMock()
        stub.list_branches.side_effect = GithubNotConfigured('not connected')
        with self._patch_service(stub):
            r = self._get()
        self.assertEqual(r.status_code, 400)
        self.assertEqual(r.data['code'], 'no_github')

    def test_404_when_repo_not_found(self) -> None:
        stub = MagicMock()
        stub.list_branches.side_effect = GithubNotFoundError('Not Found', 404)
        with self._patch_service(stub):
            r = self._get()
        self.assertEqual(r.status_code, 404)
        self.assertEqual(r.data['code'], 'not_found')

    def test_403_when_forbidden(self) -> None:
        stub = MagicMock()
        stub.list_branches.side_effect = GithubForbiddenError('forbidden', 403)
        with self._patch_service(stub):
            r = self._get()
        self.assertEqual(r.status_code, 403)
        self.assertEqual(r.data['code'], 'forbidden')

    def test_404_when_other_users_project(self) -> None:
        other = CustomUser.objects.create_user(
            email='other@example.com', password='x', first_name='X',
        )
        self.client.force_authenticate(user=other)
        r = self._get()
        self.assertEqual(r.status_code, 404)
