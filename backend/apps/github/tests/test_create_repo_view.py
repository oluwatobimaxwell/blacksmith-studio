"""`POST /api/github/repos/` — making a repository without leaving.

The reader who has no repo is the one who stalls in setup, so the
flow offers to make one. The App may not be permitted to, and that
case has to read as something they can act on rather than a bare 403.
"""

from __future__ import annotations

from unittest.mock import patch

from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from apps.github.models import GithubConnection
from apps.users.models import CustomUser
from clients.github import GithubForbiddenError

REPO = {
    'id': 42,
    'name': 'harbour',
    'full_name': 'tobi/harbour',
    'private': True,
    'language': None,
    'pushed_at': '2026-08-19T00:00:00Z',
    'description': '',
}


class CreateRepoViewTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='apprentice@example.com', password='hunter22',
        )
        self.client.force_authenticate(self.user)
        GithubConnection.objects.create(
            user=self.user, access_token='ghu_token',
            github_user_id=1, github_username='tobi',
        )

    def test_should_hand_back_the_new_repo_in_picker_shape(self) -> None:
        with patch(
            'apps.github.views.repos.GithubOAuthService.create_repo',
            return_value=REPO,
        ) as create:
            response = self.client.post(
                '/api/github/repos/', {'name': 'harbour'}, format='json',
            )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['full_name'], 'tobi/harbour')
        self.assertEqual(response.data['visibility'], 'private')
        self.assertTrue(create.call_args.kwargs['private'])

    def test_should_answer_409_when_the_name_is_taken(self) -> None:
        from clients.github import GithubRepoNameTakenError

        with patch(
            'apps.github.views.repos.GithubOAuthService.create_repo',
            side_effect=GithubRepoNameTakenError('taken', 422),
        ):
            response = self.client.post(
                '/api/github/repos/', {'name': 'booking-app'},
            )

        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()['code'], 'repo_name_taken')
        self.assertIn('booking-app', response.json()['detail'])

    @override_settings(GITHUB_APP_SLUG='blacksmith-studio-dev')
    def test_should_say_what_to_do_when_the_app_may_not_create_repos(
        self,
    ) -> None:
        # What "connected, never installed" looks like at the far end.
        # Reconnecting mints another token with the same nothing
        # behind it, so the code says which grant is missing and the
        # answer carries where to go and give it.
        with patch(
            'apps.github.views.repos.GithubOAuthService.create_repo',
            side_effect=GithubForbiddenError('Resource not accessible'),
        ):
            response = self.client.post(
                '/api/github/repos/', {'name': 'harbour'}, format='json',
            )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(response.data['code'], 'github_permission_required')
        self.assertIn('github.com/apps/', response.data['install_url'])

    def test_should_keep_the_connection_when_permission_is_the_problem(
        self,
    ) -> None:
        with patch(
            'apps.github.views.repos.GithubOAuthService.create_repo',
            side_effect=GithubForbiddenError('Resource not accessible'),
        ):
            self.client.post(
                '/api/github/repos/', {'name': 'harbour'}, format='json',
            )

        self.assertTrue(
            GithubConnection.objects.filter(user=self.user).exists(),
        )

    def test_should_reject_a_name_github_would_rewrite(self) -> None:
        # GitHub silently substitutes illegal characters, which hands
        # back a repo under a name the reader did not choose.
        response = self.client.post(
            '/api/github/repos/', {'name': 'my repo!'}, format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_should_ask_for_a_connection_first(self) -> None:
        GithubConnection.objects.filter(user=self.user).delete()

        response = self.client.post(
            '/api/github/repos/', {'name': 'harbour'}, format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)


class CreateRepoInOrganisationTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(email='apprentice@example.com', password='hunter22')
        self.client.force_authenticate(self.user)
        GithubConnection.objects.create(user=self.user, access_token='ghu_token', github_user_id=1, github_username='tobi')
        self.orgs = patch(
            'apps.github.services.repo_owner.GithubOAuthService.fetch_orgs',
            return_value=[{'id': 7, 'login': 'Harbour-Labs', 'avatar_url': ''}],
        )
        self.orgs.start()
        self.addCleanup(self.orgs.stop)

    def post(self, owner: str):
        return self.client.post('/api/github/repos/', {'name': 'harbour', 'owner': owner}, format='json')

    def test_should_create_it_in_an_organisation_blacksmith_is_installed_on(self) -> None:
        with patch('apps.github.views.repos.GithubOAuthService.create_repo', return_value=REPO) as create:
            response = self.post('harbour-labs')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(create.call_args.kwargs['org'], 'Harbour-Labs')

    def test_should_create_it_on_their_own_account_when_they_name_themselves(self) -> None:
        with patch('apps.github.views.repos.GithubOAuthService.create_repo', return_value=REPO) as create:
            self.post('Tobi')

        self.assertIsNone(create.call_args.kwargs['org'])

    def test_should_refuse_an_organisation_blacksmith_is_not_installed_on(self) -> None:
        with patch('apps.github.views.repos.GithubOAuthService.create_repo') as create:
            response = self.post('elsewhere')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('owner', response.json())
        create.assert_not_called()

    def test_should_name_the_organisation_that_already_has_the_repository(self) -> None:
        from clients.github import GithubRepoNameTakenError

        with patch(
            'apps.github.views.repos.GithubOAuthService.create_repo',
            side_effect=GithubRepoNameTakenError('taken', 422),
        ):
            response = self.post('harbour-labs')

        self.assertIn('Harbour-Labs already has', response.json()['detail'])
