"""`GET /api/github/repos/availability/` and the linked-repo marks on
the listing, which let the wizard refuse a name or a repo before the
create call does."""

from __future__ import annotations

from unittest.mock import patch

from rest_framework import status
from rest_framework.test import APITestCase

from apps.github.models import GithubConnection
from apps.users.models import CustomUser

EXISTS = 'apps.github.services.repo_availability.GithubClient.repo_exists'


class RepoAvailabilityViewTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='apprentice@example.com', password='hunter22',
        )
        self.client.force_authenticate(self.user)
        GithubConnection.objects.create(
            user=self.user, access_token='ghu_token',
            github_user_id=1, github_username='tobi',
        )

    def _get(self, name: str):
        with patch(
            'apps.github.views.repo_availability.GithubConnectionTokenService.fresh_token',
            return_value='ghu_token',
        ):
            return self.client.get(
                '/api/github/repos/availability/', {'name': name},
            )

    def test_should_say_a_free_name_is_available(self) -> None:
        with patch(EXISTS, return_value=False) as exists:
            response = self._get('harbour')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data['is_available'])
        self.assertEqual(response.data['suggestion'], '')
        exists.assert_called_once_with('tobi/harbour')

    def test_should_check_the_name_on_the_organisation_named(self) -> None:
        with patch(
            'apps.github.views.repo_availability.GithubConnectionTokenService.fresh_token',
            return_value='ghu_token',
        ), patch(EXISTS, return_value=False) as exists:
            self.client.get('/api/github/repos/availability/', {'name': 'harbour', 'owner': 'harbour-labs'})

        exists.assert_called_once_with('harbour-labs/harbour')

    def test_should_suggest_the_nearest_free_variant(self) -> None:
        taken = {'tobi/harbour', 'tobi/harbour-2'}
        with patch(EXISTS, side_effect=lambda full: full in taken):
            response = self._get('harbour')

        self.assertFalse(response.data['is_available'])
        self.assertEqual(response.data['suggestion'], 'harbour-3')

    def test_should_refuse_a_name_github_would_not_create(self) -> None:
        response = self._get('-harbour')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_should_answer_409_without_a_connection(self) -> None:
        GithubConnection.objects.filter(user=self.user).delete()

        response = self._get('harbour')

        self.assertEqual(response.status_code, status.HTTP_409_CONFLICT)


class LinkedRepoListingTests(APITestCase):
    def setUp(self) -> None:
        from apps.github.tests._factories import make_project

        self.user = CustomUser.objects.create_user(
            email='lead@example.com', password='hunter22',
        )
        self.client.force_authenticate(self.user)
        GithubConnection.objects.create(
            user=self.user, access_token='ghu_token',
            github_user_id=2, github_username='tobi',
        )
        self.project = make_project(
            self.user, name='Hospital management system',
            repo_full_name='tobi/hospital',
        )

    def _list(self, **params):
        raw = [
            {'id': 1, 'name': 'hospital', 'full_name': 'tobi/Hospital', 'private': True},
            {'id': 2, 'name': 'harbour', 'full_name': 'tobi/harbour', 'private': False},
        ]
        with patch(
            'apps.github.views.repos.GithubOAuthService.fetch_repos',
            return_value=raw,
        ), patch(
            'apps.github.views.repos.GithubConnectionTokenService.fresh_token', return_value='ghu_token',
        ):
            return self.client.get('/api/github/repos/', params)

    def test_should_name_the_project_a_repo_is_linked_to(self) -> None:
        response = self._list(organization=str(self.project.organization_id))

        by_name = {repo['name']: repo for repo in response.data}
        self.assertEqual(
            by_name['hospital']['linked_project_name'],
            'Hospital management system',
        )
        self.assertEqual(by_name['harbour']['linked_project_name'], '')

    def test_should_mark_nothing_without_a_workspace(self) -> None:
        response = self._list()

        self.assertTrue(
            all(repo['linked_project_name'] == '' for repo in response.data),
        )
