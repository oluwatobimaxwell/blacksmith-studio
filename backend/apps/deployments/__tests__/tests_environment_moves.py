"""Each kind of environment deploying to its own infrastructure, and one that moved taken off the server it left."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase

from apps.machines.enums import MachineState
from apps.machines.models import Machine
from apps.machines.services import AgentChannel, AgentVersion
from apps.previews.__tests__._factories import seed_starter_project

from apps.deployments.enums import EnvironmentKind
from apps.deployments.models import Environment, LeftEnvironment
from apps.deployments.services import (
    DeploymentProgress,
    DeploySetups,
    EnvironmentDeploys,
    EnvironmentMoves,
    Environments,
)
from apps.deployments.__tests__.tests_environments import COMMIT, IN_MEMORY, _online_machine


@IN_MEMORY
class EnvironmentMoveTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.staging = Environments.staging(self.project)
        self.first = _online_machine(self.project, 'First box')
        self.second = _online_machine(self.project, 'Second box')
        DeploySetups().update(
            self.project, production_target=self.second.infrastructure_id, staging_target=self.first.infrastructure_id,
            feature_target=self.first.infrastructure_id, web_services=[{'service': 'web', 'port': 3000}],
        )
        self.layer = mock.Mock(group_send=mock.AsyncMock())
        for patcher in (
            mock.patch.multiple(
                'apps.deployments.services.environment_deploys.PreviewSource',
                default_branch=mock.Mock(return_value='main'), commit=mock.Mock(return_value=COMMIT),
                link=mock.Mock(return_value='https://codeload.example/a.tar.gz'),
            ),
            mock.patch('apps.machines.tasks.point_machine_dns.delay'),
            mock.patch('apps.machines.services.agent_channel.get_channel_layer', return_value=self.layer),
        ):
            patcher.start()
            self.addCleanup(patcher.stop)

    def _live(self, environment: Environment):
        deployment = EnvironmentDeploys().deploy(environment)
        DeploymentProgress.finish(deployment.machine_id, {'id': str(deployment.pk), 'ok': True})
        return deployment

    def _removals(self) -> list[tuple[str, dict]]:
        return [call.args for call in self.layer.group_send.await_args_list if call.args[1]['type'] == 'machine.environment_remove']

    def test_should_deploy_each_kind_to_the_server_of_its_own_target(self) -> None:
        production = Environment.objects.create(project=self.project, kind=EnvironmentKind.PRODUCTION, label='shop-live')

        self.assertEqual(EnvironmentDeploys().deploy(self.staging).machine, self.first)
        self.assertEqual(EnvironmentDeploys().deploy(production).machine, self.second)

    def test_should_take_a_moved_environment_off_the_server_it_left_once_it_is_live_on_the_new_one(self) -> None:
        self._live(self.staging)
        self.assertEqual(self._removals(), [])

        DeploySetups().update(self.project, staging_target=self.second.infrastructure_id)
        self._live(self.staging)

        self.assertEqual(self._removals(), [(AgentChannel.group(self.first.pk), {'type': 'machine.environment_remove', 'name': self.staging.label})])
        self.assertEqual(EnvironmentMoves.pending(self.first.pk), [{'name': self.staging.label}])
        EnvironmentMoves.removed(self.first.pk, {'name': self.staging.label, 'ok': True})
        self.assertEqual(EnvironmentMoves.pending(self.first.pk), [])

    def test_should_not_move_it_while_its_new_deploy_has_not_gone_live(self) -> None:
        self._live(self.staging)
        DeploySetups().update(self.project, staging_target=self.second.infrastructure_id)

        failed = EnvironmentDeploys().deploy(self.staging)
        DeploymentProgress.finish(failed.machine_id, {'id': str(failed.pk), 'ok': False, 'error': 'Exit code 1.'})

        self.assertFalse(LeftEnvironment.objects.exists())

    def test_should_ask_a_server_that_was_offline_or_could_not_again_when_it_connects(self) -> None:
        self._live(self.staging)
        Machine.objects.filter(pk=self.first.pk).update(state=MachineState.OFFLINE)
        DeploySetups().update(self.project, staging_target=self.second.infrastructure_id)
        self._live(self.staging)

        EnvironmentMoves.removed(self.first.pk, {'name': self.staging.label, 'ok': False, 'error': 'Docker is not running.'})

        self.assertEqual(self._removals(), [])
        self.assertEqual(EnvironmentMoves.pending(self.first.pk), [{'name': self.staging.label}])

    def test_should_wait_for_a_runner_too_old_to_take_it_off(self) -> None:
        self._live(self.staging)
        Machine.objects.filter(pk=self.first.pk).update(facts={'agent': str(AgentVersion.REMOVES_ENVIRONMENTS_FROM - 1)})
        DeploySetups().update(self.project, staging_target=self.second.infrastructure_id)
        self._live(self.staging)

        self.assertEqual((self._removals(), EnvironmentMoves.pending(self.first.pk)), ([], []))
        self.assertTrue(LeftEnvironment.objects.filter(machine=self.first).exists())

    def test_should_keep_it_on_a_server_it_moved_back_to_before_it_was_taken_off(self) -> None:
        self._live(self.staging)
        Machine.objects.filter(pk=self.first.pk).update(state=MachineState.OFFLINE)
        DeploySetups().update(self.project, staging_target=self.second.infrastructure_id)
        self._live(self.staging)
        Machine.objects.filter(pk=self.first.pk).update(state=MachineState.ONLINE)

        DeploySetups().update(self.project, staging_target=self.first.infrastructure_id)
        self._live(self.staging)

        self.assertEqual(EnvironmentMoves.pending(self.first.pk), [])
        self.assertEqual(EnvironmentMoves.pending(self.second.pk), [{'name': self.staging.label}])
