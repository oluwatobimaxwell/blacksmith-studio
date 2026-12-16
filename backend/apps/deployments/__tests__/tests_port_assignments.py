"""Ports on a server given to an environment's services instead of set: each environment and each branch on one server
gets its own, kept across deploys and given back when a branch is taken down."""

from __future__ import annotations

import json
from dataclasses import replace
from unittest import mock

from django.test import TestCase

from apps.machines.models import Machine
from apps.previews.__tests__._factories import seed_starter_project
from utils.secret_box import SecretBox

from apps.deployments.enums import DeploymentState, EnvironmentKind
from apps.deployments.errors import DeployRefused
from apps.deployments.models import Deployment, PortAssignment
from apps.deployments.services import (
    DeploySetups,
    DeployTargets,
    EnvironmentDeploys,
    Environments,
    FeatureEnvironments,
    TargetVariablePreview,
)
from apps.deployments.services.port_assignments import GIVEN, NOT_GIVEN
from apps.deployments.services.target_overrides import TargetOverrides
from apps.deployments.__tests__.tests_environments import (
    COMMIT,
    IN_MEMORY,
    _online_machine,
    _serve_staging,
    _targets,
    _variable,
)

COMPOSE = b'services:\n  backend:\n    build: .\n    ports: ["8000:8000"]\n  db:\n    image: postgres\n'


class AutoPortsOverrideTests(TestCase):
    def test_should_keep_each_service_once_and_refuse_what_is_not_a_list(self) -> None:
        self.assertEqual(TargetOverrides.checked('auto_ports', ['backend', ' backend ', 'api']), ['backend', 'api'])
        with self.assertRaisesMessage(DeployRefused, 'as a list'):
            TargetOverrides.checked('auto_ports', 'backend')


@IN_MEMORY
class PortAssignmentTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.machine = _online_machine(self.project)
        self.setup = DeploySetups().update(self.project, **_targets(self.machine))
        _serve_staging(self.project, self.machine)
        for kind in (EnvironmentKind.STAGING, EnvironmentKind.FEATURE):
            DeployTargets.override(DeployTargets.of(self.setup, kind), {'auto_ports': ['backend']})
        for patcher in (
            mock.patch.multiple(
                'apps.deployments.services.environment_deploys.PreviewSource',
                default_branch=mock.Mock(return_value='main'), commit=mock.Mock(side_effect=lambda ref, branch: replace(COMMIT, branch=branch)),
                link=mock.Mock(return_value='https://codeload.example/a.tar.gz'),
            ),
            mock.patch('apps.deployments.services.compose_services.PreviewSource.read', return_value=COMPOSE),
            mock.patch('apps.machines.tasks.point_machine_dns.delay'),
            mock.patch('apps.machines.services.agent_channel.get_channel_layer', return_value=mock.Mock(group_send=mock.AsyncMock())),
        ):
            patcher.start()
            self.addCleanup(patcher.stop)

    @staticmethod
    def _opened(deployment: Deployment) -> list[dict]:
        sent = json.loads(SecretBox.default().open(deployment.sealed_instructions))
        return sent['tuning']['ports']['backend']

    def _finish(self, deployment: Deployment) -> None:
        Deployment.objects.filter(pk=deployment.pk).update(state=DeploymentState.SUCCEEDED)

    def test_should_give_each_environment_on_a_server_its_own_port_and_keep_it_across_deploys(self) -> None:
        staging = EnvironmentDeploys().deploy(Environments.staging(self.project))
        self._finish(staging)
        branch = FeatureEnvironments.deploy(self.project, 'feat/pay')
        self._finish(branch)
        again = EnvironmentDeploys().deploy(Environments.staging(self.project))

        [staging_port], [branch_port] = self._opened(staging), self._opened(branch)
        self.assertEqual((staging_port['target'], branch_port['target']), (8000, 8000))
        self.assertIn(staging_port['published'], GIVEN)
        self.assertNotEqual(staging_port['published'], branch_port['published'])
        self.assertEqual(self._opened(again), [staging_port])

    def test_should_pass_over_a_port_the_server_reports_open(self) -> None:
        Machine.objects.filter(pk=self.machine.pk).update(containers=[{'name': 'other', 'ports': [f'{GIVEN.start}→80/tcp']}])

        deployment = EnvironmentDeploys().deploy(Environments.staging(self.project))

        self.assertEqual(self._opened(deployment)[0]['published'], GIVEN.start + 1)

    def test_should_give_a_variable_the_port_given(self) -> None:
        _variable(self.project, 'API_URL', 'http://localhost:{env.configs.services.backend.port}')

        deployment = EnvironmentDeploys().deploy(Environments.staging(self.project))

        sent = json.loads(SecretBox.default().open(deployment.sealed_instructions))
        self.assertEqual(sent['variables']['API_URL'], f"http://localhost:{self._opened(deployment)[0]['published']}")

    def test_should_give_a_branchs_ports_back_when_it_is_taken_down(self) -> None:
        self._finish(FeatureEnvironments.deploy(self.project, 'feat/pay'))
        environment = FeatureEnvironments.for_branch(self.project, 'feat/pay')

        FeatureEnvironments.take_down(environment)

        self.assertFalse(PortAssignment.objects.filter(environment=environment).exists())

    def test_should_show_a_port_not_given_yet_as_given_at_deploy(self) -> None:
        _variable(self.project, 'API_URL', 'http://localhost:{env.configs.services.backend.port}')

        with mock.patch('apps.deployments.services.target_configs.PreviewSource.default_branch', return_value='main'):
            [shown] = TargetVariablePreview(DeployTargets.of(self.setup, EnvironmentKind.STAGING)).resolved()

        self.assertEqual(shown.value, f'http://localhost:{NOT_GIVEN}')
