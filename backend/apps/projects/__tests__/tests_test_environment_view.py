from __future__ import annotations

from unittest.mock import patch

from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APITestCase

from utils.probe_result import ProbeResult
from apps.projects.models import Archetype, Project, SetupPath, Specialization
from apps.users.models import CustomUser

ORIGIN = 'https://team.example.com'


@override_settings(TEAM_APP_URL=ORIGIN)
class ProjectTestEnvironmentViewTests(APITestCase):
    def setUp(self) -> None:
        cache.clear()
        self.user = CustomUser.objects.create_user(email='owner@example.com', password='x', first_name='O')
        self.project = Project.objects.create(
            user=self.user, name='Atlas', archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
            test_environment_url='https://staging.example.com',
        )
        self.client.force_authenticate(user=self.user)

    def get(self, probe: ProbeResult):
        with patch('utils.deployment_probe.DeploymentProbe.check', return_value=probe) as check:
            response = self.client.get(f'/api/projects/{self.project.id}/test-environment/')
        return response, check

    def test_should_say_a_site_refuses_the_frame(self) -> None:
        response, _ = self.get(ProbeResult(ok=True, status=200, headers={'x-frame-options': 'DENY'}))
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.data, {'url': 'https://staging.example.com', 'frame': 'refused'})

    def test_should_say_unknown_when_nothing_answers(self) -> None:
        response, _ = self.get(ProbeResult(ok=False, status=None, reason='Nothing answered at that address.'))
        self.assertEqual(response.data['frame'], 'unknown')

    def test_should_judge_a_site_that_answers_with_an_error(self) -> None:
        response, _ = self.get(ProbeResult(ok=False, status=401, headers={}))
        self.assertEqual(response.data['frame'], 'allowed')

    def test_should_ask_the_site_once_while_cached(self) -> None:
        self.get(ProbeResult(ok=True, status=200))
        _, check = self.get(ProbeResult(ok=True, status=200))
        check.assert_not_called()

    def test_should_not_ask_anything_without_an_address(self) -> None:
        self.project.test_environment_url = ''
        self.project.save(update_fields=['test_environment_url'])
        response, check = self.get(ProbeResult(ok=True, status=200))
        self.assertEqual(response.data, {'url': '', 'frame': 'unknown'})
        check.assert_not_called()

    def test_should_hide_another_persons_project(self) -> None:
        stranger = CustomUser.objects.create_user(email='s@example.com', password='x', first_name='S')
        self.client.force_authenticate(user=stranger)
        response, _ = self.get(ProbeResult(ok=True, status=200))
        self.assertEqual(response.status_code, 404)
