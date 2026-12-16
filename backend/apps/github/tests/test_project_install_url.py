"""The install link for a project comes from this deployment's App."""

from __future__ import annotations

from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from apps.projects.models import Project, Specialization
from apps.users.models import CustomUser


class ProjectInstallUrlTests(TestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(email='owner@example.com', password='x')
        self.project = Project.objects.create(
            user=self.user, name='Shop', archetype='startup-senior',
            specialization=Specialization.BACKEND, setup_path='new',
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def _get(self, project_id):
        return self.client.get(f'/api/github/projects/{project_id}/install-url')

    @override_settings(GITHUB_APP_SLUG='blacksmith-prod')
    def test_should_address_the_configured_app_and_carry_the_project(self) -> None:
        response = self._get(self.project.pk)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data['install_url'],
            f'https://github.com/apps/blacksmith-prod/installations/new?state={self.project.pk}',
        )

    @override_settings(GITHUB_APP_SLUG='')
    def test_should_give_no_link_when_no_app_is_configured(self) -> None:
        self.assertEqual(self._get(self.project.pk).data['install_url'], '')

    def test_should_not_hand_a_link_for_somebody_elses_project(self) -> None:
        stranger = CustomUser.objects.create_user(email='stranger@example.com', password='x')
        self.client.force_authenticate(stranger)

        self.assertEqual(self._get(self.project.pk).status_code, 404)
