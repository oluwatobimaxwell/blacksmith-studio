"""A developer's studio settings: theirs alone, per workspace, kept for every ticket's studio there."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.sprints.services.__tests__._factories import seed_project, seed_user

from apps.users.models import StudioSettings


class StudioSettingsApiTests(APITestCase):
    def setUp(self) -> None:
        self.user = seed_user()
        self.workspace = seed_project(self.user).organization
        self.client.force_authenticate(user=self.user)

    def _url(self, workspace=None) -> str:
        return f'/api/studio-settings/{(workspace or self.workspace).pk}/'

    def test_should_start_on_building_it_for_them(self) -> None:
        response = self.client.get(self._url())

        self.assertEqual(response.data, {'working_style': 'build'})
        self.assertFalse(StudioSettings.objects.exists())

    def test_should_keep_what_they_choose_and_change_it_later(self) -> None:
        self.client.put(self._url(), {'working_style': 'teach'}, format='json')
        response = self.client.put(self._url(), {'working_style': 'explain'}, format='json')

        self.assertEqual(response.data, {'working_style': 'explain'})
        self.assertEqual(StudioSettings.objects.get(user=self.user, organization=self.workspace).working_style, 'explain')

    def test_should_keep_a_setting_to_its_workspace(self) -> None:
        from apps.organizations.__tests__.factories import make_academy

        other = make_academy(owner=self.user)
        self.client.put(self._url(), {'working_style': 'teach'}, format='json')

        self.assertEqual(self.client.get(self._url(other)).data, {'working_style': 'build'})

    def test_should_refuse_a_style_that_does_not_exist(self) -> None:
        self.assertEqual(self.client.put(self._url(), {'working_style': 'magic'}, format='json').status_code, 400)

    def test_should_hide_a_workspace_they_are_not_in(self) -> None:
        self.client.force_authenticate(user=seed_user(email='zed@example.com'))

        self.assertEqual(self.client.get(self._url()).status_code, 404)
