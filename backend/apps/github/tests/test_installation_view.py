"""`GET /api/github/installation/` — is the App on their account?

The question the repository step has to ask before it offers to make
one. Connecting and installing are two grants, people arrive with only
the first, and a user-to-server token with no installation behind it
can write nothing at all.
"""

from __future__ import annotations

from unittest.mock import patch

from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from apps.github.models import GithubConnection
from apps.users.models import CustomUser
from clients.github import GithubAuthError
from clients.github.dtos import GithubInstallation


def _installation(login: str) -> GithubInstallation:
    return GithubInstallation(
        id=1, app_slug='blacksmith-studio-dev',
        account_login=login, repository_selection='all',
    )


class InstallationViewTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='apprentice@example.com', password='hunter22',
        )
        self.client.force_authenticate(self.user)
        self.connection = GithubConnection.objects.create(
            user=self.user, access_token='ghu_token',
            github_user_id=1, github_username='Tobi',
        )

    def _get(self, installations):
        with patch(
            'apps.github.views.installation.GithubClient',
        ) as client, patch(
            'apps.github.views.installation.GithubConnectionTokenService',
        ) as tokens:
            tokens.return_value.fresh_token.return_value = 'ghu_fresh'
            client.return_value.list_user_installations.return_value = (
                installations
            )
            return self.client.get('/api/github/installation/')

    def test_should_say_when_it_is_on_their_account(self) -> None:
        # Case matters to nobody but string comparison, and GitHub
        # hands back whatever casing they signed up with.
        response = self._get([_installation('tobi')])

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['installed'])

    def test_should_not_count_an_org_they_installed_it_on(self) -> None:
        # What this gates is acting on their personal account, which
        # is where the wizard creates repositories. An install on an
        # org buys them nothing there.
        response = self._get([_installation('acme-corp')])

        self.assertFalse(response.data['installed'])

    @override_settings(GITHUB_APP_SLUG='blacksmith-studio-dev')
    def test_should_say_where_to_go_and_install_it(self) -> None:
        response = self._get([])

        self.assertFalse(response.data['installed'])
        self.assertIn(
            'github.com/apps/', response.data['install_url'],
        )

    def test_should_answer_409_without_a_connection(self) -> None:
        self.connection.delete()

        response = self.client.get('/api/github/installation/')

        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)

    def test_should_clear_a_connection_github_has_stopped_honouring(
        self,
    ) -> None:
        # The same self-heal every other read runs: a page reading
        # "connected as @them" beside a button that 401s is the
        # contradiction worth avoiding.
        with patch(
            'apps.github.views.installation.GithubClient',
        ) as client, patch(
            'apps.github.views.installation.GithubConnectionTokenService',
        ) as tokens:
            tokens.return_value.fresh_token.return_value = 'ghu_fresh'
            client.return_value.list_user_installations.side_effect = (
                GithubAuthError('bad credentials', 401)
            )
            response = self.client.get('/api/github/installation/')

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertFalse(GithubConnection.objects.filter(
            user=self.user,
        ).exists())
