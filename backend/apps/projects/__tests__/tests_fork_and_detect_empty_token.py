"""Empty-token guard on the project-setup helpers.

`fork_template` (POST /api/projects/<pk>/fork-template/) and
`detect_installation` (POST /api/projects/<pk>/detect-installation/)
both need the caller's OAuth token to talk to GitHub as the user. If
the `GithubConnection.access_token` was blanked by the resolver's
self-heal, they used to hand `''` to `GithubClient`, which either
produced a cryptic 400 or wasted an HTTP round-trip before failing.
With the empty-token guard they short-circuit to the same 409
"connect your GitHub" response the "no row at all" case returns —
matching the semantics `UserOAuthProvider._connection_for` and every
other credential-consuming site now use.
"""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.github.models import GithubConnection
from apps.projects.models import (
    Archetype, Project, ProjectTemplate, SetupPath, Specialization,
)
from apps.users.models import CustomUser


def _seed() -> tuple[CustomUser, Project]:
    user = CustomUser.objects.create_user(
        email='owner@example.com', password='x', first_name='O',
    )
    project = Project.objects.create(
        user=user, name='Atlas',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
        repo_full_name='octo/repo',
    )
    return user, project


class ForkTemplateEmptyTokenTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed()
        self.template = ProjectTemplate.objects.create(
            name='Starter', slug='starter',
            description='Bootstrap repo.',
            source_repo_full_name='blacksmith/starter',
        )
        self.client.force_authenticate(user=self.user)
        self.url = f'/api/projects/{self.project.id}/fork-template/'

    def test_should_return_409_when_stored_token_is_blank(self) -> None:
        GithubConnection.objects.create(
            user=self.user, access_token='', scope='repo',
            github_user_id=1, github_username='octocat',
        )
        response = self.client.post(
            self.url, {'template_id': str(self.template.id)},
        )
        # 409 is the "connect GitHub first" response — same as when
        # no row exists at all. The guard fires before the
        # `RepoSetupService` construction, so we never reach GitHub
        # with a garbage token.
        self.assertEqual(response.status_code, 409)
        self.assertIn('Connect your GitHub', response.data['detail'])


class DetectInstallationEmptyTokenTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed()
        self.client.force_authenticate(user=self.user)
        self.url = f'/api/projects/{self.project.id}/detect-installation/'

    def test_should_return_409_when_stored_token_is_blank(self) -> None:
        GithubConnection.objects.create(
            user=self.user, access_token='', scope='repo',
            github_user_id=1, github_username='octocat',
        )
        response = self.client.post(self.url)
        self.assertEqual(response.status_code, 409)
        self.assertIn('Connect your GitHub', response.data['detail'])
