"""Deploying to an infrastructure of more than one server: sent as a stack to its manager, its containers found on
whichever server runs them."""

from __future__ import annotations

import json
from unittest import mock

from django.core.cache import cache
from django.test import TestCase

from apps.machines.enums import DeployMode, MachineState
from apps.machines.errors import MachineRefused
from apps.machines.models import Machine
from apps.machines.services import AgentChannel, AgentVersion, MachineLinks
from apps.previews.__tests__._factories import seed_starter_project
from utils.secret_box import SecretBox

from apps.deployments.enums import DeploymentState
from apps.deployments.errors import DeployRefused, ServerCommandRefused
from apps.deployments.models import Deployment
from apps.deployments.services import (
    ComposeService, ContainerTerminals, DeploymentContainers, DeploySetups, EnvironmentDeploys, Environments, ServerCommands,
    ServicePlacements,
)
from apps.deployments.__tests__.tests_container_terminals import LOCAL_CACHE
from apps.deployments.__tests__.tests_environments import COMMIT, IN_MEMORY, _online_machine, _targets


SENT = 'apps.machines.services.agent_channel.AgentChannel.send'


def _worker(manager: Machine, containers: list[dict] | None = None) -> Machine:
    worker, _ = MachineLinks().add_node(manager.infrastructure, user=None, name='Box 2')
    facts = {'agent': AgentVersion.CURRENT, 'swarm_node_id': 'n2', 'swarm_state': 'active'}
    Machine.objects.filter(pk=worker.pk).update(state=MachineState.ONLINE, facts=facts, containers=containers or [])
    worker.refresh_from_db()
    return worker


class SwarmTestCase(TestCase):
    def setUp(self) -> None:
        cache.clear()
        self.project = seed_starter_project()
        self.staging = Environments.staging(self.project)
        self.manager = _online_machine(self.project)
        DeploySetups().update(self.project, **_targets(self.manager), web_services=[{'service': 'web', 'port': 3000}])
        source = mock.patch.multiple(
            'apps.deployments.services.environment_deploys.PreviewSource',
            default_branch=mock.Mock(return_value='main'), commit=mock.Mock(return_value=COMMIT),
            link=mock.Mock(return_value='https://codeload.example/a.tar.gz'),
        )
        source.start()
        self.addCleanup(source.stop)
        dns = mock.patch('apps.machines.tasks.point_machine_dns.delay')
        dns.start()
        self.addCleanup(dns.stop)

    @staticmethod
    def _instructions(deployment: Deployment) -> dict:
        return json.loads(SecretBox.default().open(deployment.sealed_instructions))

    def _served(self) -> Deployment:
        return Deployment.objects.create(
            machine=self.manager, environment=self.staging, name=self.staging.label, compose_file='compose.yml', state=DeploymentState.SUCCEEDED,
        )


@IN_MEMORY
@LOCAL_CACHE
class SwarmDeployTests(SwarmTestCase):

    def test_should_deploy_on_one_server_with_compose_and_across_several_as_a_stack_with_a_registry(self) -> None:
        alone = self._instructions(EnvironmentDeploys().deploy(self.staging))
        Deployment.objects.update(state=DeploymentState.SUCCEEDED)
        _worker(self.manager)
        across = self._instructions(EnvironmentDeploys().deploy(self.staging))

        self.assertEqual((alone['mode'], 'registry' in alone), (DeployMode.COMPOSE, False))
        self.assertEqual(across['mode'], DeployMode.SWARM)
        self.assertTrue(across['registry'].startswith('blacksmith-registry.staging-box-'))

    def test_should_find_a_stacks_containers_on_every_server_and_open_a_terminal_where_one_runs(self) -> None:
        container = {'name': f'{self.staging.label}_web.1.abc', 'group': self.staging.label, 'group_kind': 'stack', 'service': 'web'}
        worker = _worker(self.manager, [container])
        deployment = Deployment.objects.create(
            machine=self.manager, environment=self.staging, name=self.staging.label, compose_file='compose.yml', state=DeploymentState.SUCCEEDED,
        )

        with mock.patch('apps.machines.services.agent_channel.get_channel_layer', return_value=mock.Mock(group_send=mock.AsyncMock())):
            session = ContainerTerminals().open(
                user=self.project.user, project_id=str(self.project.pk), deployment_id=str(deployment.pk),
                container=container['name'], cols='80', rows='24',
            )

        self.assertEqual([each['name'] for each in DeploymentContainers.of(deployment)], [container['name']])
        self.assertEqual(session.machine, worker)

    def test_should_run_a_command_inside_a_service_on_the_server_its_container_runs_on(self) -> None:
        container = {'name': f'{self.staging.label}_web.1.abc', 'group': self.staging.label, 'group_kind': 'stack',
                     'service': f'{self.staging.label}_web', 'state': 'running'}
        worker = _worker(self.manager, [container])
        self._served()

        with self.assertRaisesMessage(ServerCommandRefused, 'Give the service'):
            ServerCommands().request(project=self.project, chat={}, user=self.project.user, command='ls')
        with self.assertRaisesMessage(ServerCommandRefused, 'No container of api'):
            ServerCommands().request(project=self.project, chat={}, user=self.project.user, command='ls', service='api')
        command = ServerCommands().request(project=self.project, chat={}, user=self.project.user, command='ls', service='web')
        layer = mock.Mock(group_send=mock.AsyncMock())
        with mock.patch('apps.machines.services.agent_channel.get_channel_layer', return_value=layer):
            ServerCommands().allow(command, self.project.user)

        group, event = layer.group_send.await_args.args
        self.assertEqual(group, AgentChannel.group(worker.pk))
        self.assertEqual(event['command']['container'], container['name'])
        command.refresh_from_db()
        self.assertEqual(command.machine, worker)

    def test_should_fail_a_command_whose_service_stopped_before_it_was_allowed(self) -> None:
        container = {'name': 'web.1', 'group': self.staging.label, 'group_kind': 'stack', 'service': 'web', 'state': 'running'}
        worker = _worker(self.manager, [container])
        self._served()
        command = ServerCommands().request(project=self.project, chat={}, user=self.project.user, command='ls', service='web')
        Machine.objects.filter(pk=worker.pk).update(containers=[])

        ServerCommands().allow(command, self.project.user)

        self.assertEqual(command.error, 'No container of web is running, so the command did not run.')


@IN_MEMORY
@LOCAL_CACHE
class ServicePlacementTests(SwarmTestCase):
    """Where a service with data runs across the servers."""

    def setUp(self) -> None:
        super().setUp()
        self.worker = _worker(self.manager)
        self.services = [
            ComposeService('web', 3000, binds=True),
            ComposeService('db', None, volumes=('data',)),
            ComposeService('backup', None, volumes=('dumps',)),
        ]
        read = mock.patch('apps.deployments.services.service_placements.ComposeServices.read', return_value=self.services)
        read.start()
        self.addCleanup(read.stop)

    def test_should_keep_a_service_with_a_code_folder_or_a_shared_volume_on_the_main(self) -> None:
        shared = [ComposeService('db', None, volumes=('data',)), ComposeService('backup', None, volumes=('data',))]

        self.assertIn('folder of the code', ServicePlacements.problem(self.services[0], self.services))
        self.assertIn('shares a volume with backup', ServicePlacements.problem(shared[0], shared))
        self.assertEqual(ServicePlacements.problem(self.services[1], self.services), '')

    def test_should_move_a_deployed_service_by_the_main_and_deploy_it_there_after(self) -> None:
        self._served()

        with mock.patch(SENT) as sent:
            placement = ServicePlacements().place(self.staging, 'db', self.worker.pk)
        sent.assert_called_once_with(self.manager.pk, {'type': 'machine.swarm', 'message': {
            'type': 'swarm_move', 'id': str(placement.pk), 'services': [f'{self.staging.label}_db'], 'to': 'n2',
        }})
        with self.assertRaisesMessage(DeployRefused, 'being moved'):
            EnvironmentDeploys().deploy(self.staging)

        ServicePlacements.moved(self.manager.pk, {'id': str(placement.pk), 'ok': True})
        Deployment.objects.update(state=DeploymentState.SUCCEEDED)
        instructions = self._instructions(EnvironmentDeploys().deploy(self.staging))

        self.assertEqual(instructions['placements'], {'db': 'n2'})
        rows = {row['service']: row for row in ServicePlacements().listing(self.staging)}
        self.assertEqual((rows['db']['machine'], rows['backup']['machine']), (self.worker.pk, self.manager.pk))
        with self.assertRaisesMessage(MachineRefused, 'Move db of'):
            MachineLinks.remove(self.worker)

    def test_should_keep_it_where_it_was_when_the_move_fails(self) -> None:
        self._served()
        with mock.patch(SENT):
            placement = ServicePlacements().place(self.staging, 'db', self.worker.pk)

        ServicePlacements.moved(self.manager.pk, {'id': str(placement.pk), 'ok': False, 'error': 'db could not be moved.'})

        placement.refresh_from_db()
        self.assertEqual((placement.machine, placement.moving_to, placement.error), (self.manager, None, 'db could not be moved.'))
        self.assertEqual(ServicePlacements.for_deploy(self.staging, self.manager), {})

    def test_should_place_a_service_never_deployed_at_once(self) -> None:
        with mock.patch(SENT) as sent:
            ServicePlacements().place(self.staging, 'db', self.worker.pk)

        sent.assert_not_called()
        self.assertEqual(ServicePlacements.for_deploy(self.staging, self.manager), {'db': 'n2'})
