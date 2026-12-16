"""A branch starts from a copy of staging's data: on its first deploy, on the first after it was taken down, and on a
redeploy that asks; from staging served on the same server or infrastructure, refused in a sentence otherwise."""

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
from apps.deployments.services import DeploySetups, Environments, FeatureEnvironments
from apps.deployments.__tests__.tests_environments import IN_MEMORY, _online_machine, _serve_staging, _targets
from apps.deployments.__tests__.tests_feature_environments import DNS, WEB, _read_branches_from_a_fake_source


def _copied_from(deployment: Deployment) -> str:
    return json.loads(SecretBox.default().open(deployment.sealed_instructions)).get('copy_from', '')


@IN_MEMORY
class StagingDataTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.machine = _online_machine(self.project)
        DeploySetups().update(self.project, **_targets(self.machine), web_services=WEB)
        _read_branches_from_a_fake_source(self)
        for patcher in (mock.patch(DNS), mock.patch('apps.machines.services.agent_channel.get_channel_layer', return_value=mock.Mock(group_send=mock.AsyncMock()))):
            patcher.start()
            self.addCleanup(patcher.stop)

    def _deploy(self, **options) -> Deployment:
        deployment = FeatureEnvironments.deploy(self.project, 'feat/pay', **options)
        Deployment.objects.filter(pk=deployment.pk).update(state=DeploymentState.SUCCEEDED)
        return deployment

    def test_should_copy_stagings_data_on_a_first_deploy_and_on_a_redeploy_that_asks_only(self) -> None:
        _serve_staging(self.project, self.machine)
        staging = Environments.staging(self.project).label

        first, again, asked = self._deploy(), self._deploy(), self._deploy(copy_data=True)

        self.assertEqual([_copied_from(each) for each in (first, again, asked)], [staging, '', staging])
        self.assertEqual([each.copies_staging_data for each in (first, again, asked)], [True, False, True])

    def test_should_copy_again_when_a_branch_taken_down_opens_again(self) -> None:
        _serve_staging(self.project, self.machine)
        self._deploy()
        FeatureEnvironments.take_down(FeatureEnvironments.for_branch(self.project, 'feat/pay'))

        self.assertEqual(_copied_from(self._deploy()), Environments.staging(self.project).label)

    def test_should_refuse_a_first_deploy_while_staging_is_not_served_and_leave_no_record(self) -> None:
        with self.assertRaisesMessage(DeployRefused, 'Staging has not gone live yet'):
            self._deploy()

        self.assertIsNone(FeatureEnvironments.for_branch(self.project, 'feat/pay'))

    def test_should_refuse_staging_served_from_another_server(self) -> None:
        _serve_staging(self.project, _online_machine(self.project, name='Other box'))

        with self.assertRaisesMessage(DeployRefused, "Staging runs on Other box, and feature environments deploy to"):
            self._deploy()

    def test_should_refuse_a_runner_too_old_to_copy(self) -> None:
        _serve_staging(self.project, self.machine)
        Machine.objects.filter(pk=self.machine.pk).update(facts={**self.machine.facts, 'agent': '13'})

        with self.assertRaisesMessage(DeployRefused, "runs an older runner, which cannot copy staging's data"):
            self._deploy()


@IN_MEMORY
class CopyDataApiTests(APITestCase):
    def test_should_copy_stagings_data_again_when_the_redeploy_asks(self) -> None:
        project = seed_starter_project()
        machine = _online_machine(project)
        DeploySetups().update(project, **_targets(machine), web_services=WEB)
        _serve_staging(project, machine)
        _read_branches_from_a_fake_source(self)
        self.client.force_authenticate(project.user)
        url = f'/api/deployments/{project.pk}/branches/deploy/'
        with mock.patch(DNS):
            first = self.client.post(url, {'branch': 'feat/pay'}, format='json')
            Deployment.objects.filter(pk=first.data['id']).update(state=DeploymentState.SUCCEEDED)
            again = self.client.post(url, {'branch': 'feat/pay', 'copy_data': True}, format='json')

        self.assertEqual(again.status_code, 201)
        self.assertEqual(_copied_from(Deployment.objects.get(pk=again.data['id'])), Environments.staging(project).label)
