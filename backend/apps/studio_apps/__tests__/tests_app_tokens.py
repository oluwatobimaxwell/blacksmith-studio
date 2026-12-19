"""The tokens an app's screen calls Studio with: for the person using it, in one project, checked on every call."""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

from django.utils import timezone
from rest_framework.test import APIClient

from apps.organizations.__tests__.factories import make_user
from apps.projects.models import ProjectMembership

from apps.studio_apps.models import InstallationStatus
from apps.studio_apps.__tests__._app_api_test_case import AppApiTestCase


class AppTokenTests(AppApiTestCase):
    def test_should_give_a_project_member_a_token_for_an_app_on_for_it(self) -> None:
        response = self._api('get', 'tickets/', self._token())

        self.assertEqual(response.status_code, 200, response.content)

    def test_should_refuse_a_token_for_someone_off_the_project(self) -> None:
        client = APIClient()
        client.force_authenticate(make_user('stranger@example.com'))

        response = client.post(f'/api/projects/{self.project.pk}/apps/{self.installation.pk}/token/', {}, format='json')

        self.assertIn(response.status_code, (403, 404))

    def test_should_refuse_a_token_for_an_app_not_on_for_the_project(self) -> None:
        self.installation.status = InstallationStatus.SUSPENDED
        self.installation.save(update_fields=['status'])
        client = APIClient()
        client.force_authenticate(self.member)

        response = client.post(f'/api/projects/{self.project.pk}/apps/{self.installation.pk}/token/', {}, format='json')

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data['detail'], 'This app is not on for this project.')

    def test_should_stop_a_token_once_the_app_is_suspended(self) -> None:
        token = self._token()
        self.installation.status = InstallationStatus.SUSPENDED
        self.installation.save(update_fields=['status'])

        self.assertEqual(self._api('get', 'tickets/', token).status_code, 401)

    def test_should_stop_a_token_once_its_person_leaves_the_project(self) -> None:
        token = self._token()
        ProjectMembership.objects.filter(project=self.project, user=self.member).delete()

        self.assertEqual(self._api('get', 'tickets/', token).status_code, 401)

    def test_should_stop_a_token_after_its_hour(self) -> None:
        token = self._token()
        later = timezone.now() + timedelta(hours=1, minutes=1)

        with patch('django.core.signing.time.time', return_value=later.timestamp()):
            self.assertEqual(self._api('get', 'tickets/', token).status_code, 401)

    def test_should_refuse_a_changed_token(self) -> None:
        token = self._token()

        self.assertEqual(self._api('get', 'tickets/', token[:-2] + 'xx').status_code, 401)

    def test_should_not_take_a_persons_own_session(self) -> None:
        client = APIClient()
        client.force_authenticate(self.member)

        self.assertIn(client.get('/api/apps/2026-12/tickets/').status_code, (401, 403))

    def test_should_serve_only_the_dated_versions_studio_supports(self) -> None:
        self.assertEqual(APIClient().get('/api/apps/2020-01/tickets/').status_code, 404)
