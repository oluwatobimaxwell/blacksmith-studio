"""A deploy can rebuild its images from scratch when asked: the runner is told to, and one too old to is refused in a
sentence."""

from __future__ import annotations

import json
from unittest import mock

from django.test import TestCase
from rest_framework.test import APITestCase

from apps.machines.models import Machine
from apps.previews.__tests__._factories import seed_starter_project
from utils.secret_box import SecretBox

from apps.deployments.enums import DeploymentState
from apps.deployments.errors import DeployRefused
from apps.deployments.models import Deployment
from apps.deployments.services import DeploySetups, FeatureEnvironments
from apps.deployments.__tests__.tests_environments import IN_MEMORY, _online_machine, _serve_staging, _targets
from apps.deployments.__tests__.tests_feature_environments import DNS, WEB, _read_branches_from_a_fake_source


def _rebuilds(deployment: Deployment) -> bool:
    return bool(json.loads(SecretBox.default().open(deployment.sealed_instructions)).get('rebuild'))


@IN_MEMORY
class RebuildImagesTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.machine = _online_machine(self.project)
        DeploySetups().update(self.project, **_targets(self.machine), web_services=WEB)
        _serve_staging(self.project, self.machine)
        _read_branches_from_a_fake_source(self)
        for patcher in (mock.patch(DNS), mock.patch('apps.machines.services.agent_channel.get_channel_layer', return_value=mock.Mock(group_send=mock.AsyncMock()))):
            patcher.start()
            self.addCleanup(patcher.stop)

    def _deploy(self, **options) -> Deployment:
        deployment = FeatureEnvironments.deploy(self.project, 'feat/pay', **options)
        Deployment.objects.filter(pk=deployment.pk).update(state=DeploymentState.SUCCEEDED)
        return deployment

    def test_should_tell_the_runner_to_rebuild_only_when_asked(self) -> None:
        cached, rebuilt = self._deploy(), self._deploy(rebuild=True)

        self.assertEqual([_rebuilds(each) for each in (cached, rebuilt)], [False, True])

    def test_should_refuse_a_runner_too_old_to_rebuild(self) -> None:
        Machine.objects.filter(pk=self.machine.pk).update(facts={**self.machine.facts, 'agent': '14'})

        with self.assertRaisesMessage(DeployRefused, 'runs an older runner, which cannot rebuild images from scratch'):
            self._deploy(rebuild=True)


@IN_MEMORY
class RebuildImagesApiTests(APITestCase):
    def test_should_rebuild_a_branchs_images_when_the_deploy_asks(self) -> None:
        project = seed_starter_project()
        machine = _online_machine(project)
        DeploySetups().update(project, **_targets(machine), web_services=WEB)
        _serve_staging(project, machine)
        _read_branches_from_a_fake_source(self)
        self.client.force_authenticate(project.user)
        with mock.patch(DNS):
            response = self.client.post(f'/api/deployments/{project.pk}/branches/deploy/', {'branch': 'feat/pay', 'rebuild': True}, format='json')

        self.assertEqual(response.status_code, 201)
        self.assertTrue(_rebuilds(Deployment.objects.get(pk=response.data['id'])))
