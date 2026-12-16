"""A deploy across nodes: the Compose file made into a stack, its images pushed, and `docker stack deploy`."""

from __future__ import annotations

import asyncio
import json
import tempfile
from pathlib import Path
from unittest import mock

from django.test import SimpleTestCase

from services.machine_agent.agent.compose_deploy import ComposeDeploy
from services.machine_agent.agent.deploy_layout import DeployLayout
from services.machine_agent.agent.deploys import Deploys
from services.machine_agent.agent.image_override import ImageOverride
from services.machine_agent.agent.outbox import Outbox
from services.machine_agent.agent.stack_deploy import StackDeploy
from services.machine_agent.agent.stack_file import StackFile
from services.machine_agent.agent.swarm import Swarm
from services.machine_agent.agent.swarm_unreachable import SwarmUnreachable
from services.machine_agent.agent.__tests__.tests_deploys import _drain, _lines, _tarball

CONFIG = {
    'name': 'shop',
    'services': {
        'web': {
            'image': 'registry.box.example.dev/shop/web:abc123',
            'build': {'context': '.'},
            'container_name': 'shop-web',
            'depends_on': {'db': {'condition': 'service_healthy'}},
            'env_file': ['.env'],
            'environment': {'API_KEY': 'sk-1', 'UNSET': None},
            'ports': [{'mode': 'ingress', 'target': 3000, 'published': '8080', 'protocol': 'tcp', 'host_ip': '0.0.0.0'}],
            'networks': {'default': None, 'blacksmith-mesh': None},
            'labels': {'traefik.enable': 'true', 'traefik.docker.network': 'blacksmith-mesh', 'team': 'shop'},
        },
        'db': {
            'image': 'postgres:17',
            'restart': 'unless-stopped',
            'volumes': [{'type': 'volume', 'source': 'data', 'target': '/var/lib/postgresql/data', 'volume': {}}],
        },
    },
    'networks': {'default': {'name': 'shop_default'}, 'blacksmith-mesh': {'name': 'blacksmith-mesh', 'external': True}},
    'volumes': {'data': {'name': 'shop_data'}},
}


class StackFileTests(SimpleTestCase):
    def test_should_leave_out_what_swarm_ignores_and_name_it(self) -> None:
        stack = StackFile(CONFIG, 'node-1')

        web = stack.stack()['services']['web']
        self.assertNotIn('build', web)
        self.assertNotIn('container_name', web)
        self.assertEqual(stack.ignored(), ['web: container_name, depends_on', 'db: restart'])

    def test_should_move_the_routers_labels_onto_the_service_for_swarm(self) -> None:
        web = StackFile(CONFIG, 'node-1').stack()['services']['web']

        self.assertEqual(web['labels'], {'team': 'shop'})
        self.assertEqual(web['deploy']['labels'], {'traefik.enable': 'true', 'traefik.swarm.network': 'blacksmith-mesh'})

    def test_should_pin_a_service_with_a_volume_to_the_manager(self) -> None:
        services = StackFile(CONFIG, 'node-1').stack()['services']

        self.assertEqual(services['db']['deploy']['placement']['constraints'], ['node.id == node-1'])
        self.assertNotIn('placement', services['web'].get('deploy', {}))

    def test_should_make_its_own_networks_encrypted_overlays_and_keep_volume_names(self) -> None:
        stack = StackFile(CONFIG, 'node-1').stack()

        self.assertEqual(stack['networks']['default'], {'name': 'shop_default', 'driver': 'overlay', 'attachable': True, 'driver_opts': {'encrypted': ''}})
        self.assertEqual(stack['networks']['blacksmith-mesh'], {'name': 'blacksmith-mesh', 'external': True})
        self.assertEqual(stack['volumes'], {'data': {'name': 'shop_data'}})

    def test_should_tidy_ports_and_variables_for_the_stack_format(self) -> None:
        web = StackFile(CONFIG, 'node-1').stack()['services']['web']

        self.assertEqual(web['ports'], [{'target': 3000, 'published': 8080, 'protocol': 'tcp', 'mode': 'ingress'}])
        self.assertEqual(web['environment'], {'API_KEY': 'sk-1'})

    def test_should_leave_out_keys_compose_wrote_as_null(self) -> None:
        config = {'services': {'web': {'image': 'nginx', 'command': None, 'entrypoint': None}}}

        self.assertEqual(StackFile(config, 'node-1').stack()['services']['web'], {'image': 'nginx'})

    def test_should_refuse_what_swarm_cannot_run_naming_the_service(self) -> None:
        config = {'services': {'vpn': {'image': 'wireguard', 'network_mode': 'host'}}}

        self.assertIn('vpn sets network_mode', StackFile(config, 'node-1').problem())
        self.assertEqual(StackFile(CONFIG, 'node-1').problem(), '')


class ImageOverrideTests(SimpleTestCase):
    def test_should_name_each_built_service_after_its_image_in_the_registry(self) -> None:
        self.assertEqual(ImageOverride.image('registry.box.example.dev', 'shop', 'Web', 'abc123def4567890'), 'registry.box.example.dev/shop/web:abc123def456')


class StackDeployTests(SimpleTestCase):
    def _run(self, folder: Path, config: dict, **message) -> tuple[list[dict], list[tuple]]:
        outbox = Outbox()
        swarm = mock.Mock(ensure=mock.Mock(return_value={'node_id': 'node-1', 'address': '10.0.0.1:2377', 'token': 't'}))
        registry = mock.Mock(password='pw')
        process = mock.Mock(returncode=0, stdout=_lines([b'done\n']), communicate=mock.AsyncMock(return_value=(b'', b'')))
        process.wait = mock.AsyncMock(return_value=0)
        described = mock.Mock(returncode=0, communicate=mock.AsyncMock(return_value=(json.dumps(config).encode(), b'')))
        commands = []

        async def spawn(*command, **kwargs):
            if 'config' in command:
                return described
            if command[:3] == ('docker', 'stack', 'services'):
                return mock.Mock(returncode=0, communicate=mock.AsyncMock(return_value=(b'', b'')))
            commands.append(command)
            return process

        given = {'id': 'd1', 'name': 'shop', 'mode': 'swarm', 'commit': 'abc123', 'registry': 'registry.box.example.dev',
                 'source_url': 'https://x', 'compose_file': 'compose.yml', 'variables': {}, **message}
        with mock.patch('urllib.request.urlopen', return_value=_tarball({'compose.yml': ''})), \
                mock.patch('asyncio.create_subprocess_exec', side_effect=spawn):
            asyncio.run(StackDeploy(folder, given, outbox, mock.Mock(), swarm, registry).run())
        self.registry = registry
        return _drain(outbox), commands

    def test_should_build_push_and_deploy_the_stack_then_take_its_file_away(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            sent, commands = self._run(Path(folder), CONFIG)
            layout = DeployLayout(Path(folder), 'shop')

            self.assertEqual(commands[0][:3], ('docker', 'login', 'registry.box.example.dev'))
            self.assertEqual([each[-2:] for each in commands[1:3]], [('build', 'web'), ('push', 'web')])
            self.assertEqual(commands[3][-2:], ('down', '--remove-orphans'))
            self.assertEqual(commands[4][:3], ('docker', 'stack', 'deploy'))
            self.assertFalse(layout.stack.exists())
        self.registry.ensure.assert_called_once_with('registry.box.example.dev', 'node-1')
        self.assertEqual(sent[-1], {'type': 'deploy_done', 'id': 'd1', 'ok': True, 'error': ''})
        log = [line for each in sent if each['type'] == 'deploy_log' for line in each['lines']]
        self.assertIn('Swarm does not use these, so they were left out: web: container_name, depends_on; db: restart', log)

    def test_should_refuse_before_building_what_swarm_cannot_run(self) -> None:
        config = {'services': {'vpn': {'image': 'wireguard', 'network_mode': 'host', 'build': {'context': '.'}}}}
        with tempfile.TemporaryDirectory() as folder:
            sent, commands = self._run(Path(folder), config)

        self.assertEqual(commands, [])
        self.assertIn('vpn sets network_mode', sent[-1]['error'])


class BackToOneNodeTests(SimpleTestCase):
    def test_should_take_the_stack_down_and_wait_for_its_networks_before_compose_starts(self) -> None:
        outbox = Outbox()
        process = mock.Mock(returncode=0, stdout=_lines([b'done\n']))
        process.wait = mock.AsyncMock(return_value=0)
        described = mock.Mock(returncode=0, communicate=mock.AsyncMock(return_value=(b'{"services": {}}', b'')))
        networks = iter([b'abc123\n', b''])
        commands = []

        async def spawn(*command, **kwargs):
            if 'config' in command:
                return described
            if command[:3] == ('docker', 'stack', 'services'):
                return mock.Mock(returncode=0, communicate=mock.AsyncMock(return_value=(b'shop_web\n', b'')))
            commands.append(command)
            if command[:3] == ('docker', 'network', 'ls'):
                return mock.Mock(communicate=mock.AsyncMock(return_value=(next(networks), b'')))
            return process

        with tempfile.TemporaryDirectory() as folder:
            message = {'id': 'd1', 'name': 'shop', 'source_url': 'https://x', 'compose_file': 'compose.yml', 'variables': {}}
            with mock.patch('urllib.request.urlopen', return_value=_tarball({'compose.yml': ''})), \
                    mock.patch('asyncio.create_subprocess_exec', side_effect=spawn):
                asyncio.run(ComposeDeploy(Path(folder), message, outbox, mock.Mock()).run())

        self.assertEqual(commands[0], ('docker', 'stack', 'rm', '--detach=false', 'shop'))
        self.assertEqual([each[:3] for each in commands[1:3]], [('docker', 'network', 'ls')] * 2)
        self.assertEqual(commands[3][-3:], ('up', '-d', '--remove-orphans'))
        self.assertTrue(_drain(outbox)[-1]['ok'])


class DeploysModeTests(SimpleTestCase):
    def test_should_run_a_deploy_across_nodes_as_a_stack(self) -> None:
        async def sent(mode: str) -> tuple[int, int]:
            with mock.patch.object(StackDeploy, 'run', autospec=True) as stack, \
                    mock.patch('services.machine_agent.agent.deploys.ComposeDeploy.run', autospec=True) as compose:
                Deploys(Path('/nowhere'), Outbox(), mock.Mock(), mock.Mock(), mock.Mock()).handle(
                    {'type': 'deploy', 'id': f'd-{mode}', 'name': 'shop', 'compose_file': 'compose.yml', 'source_url': 'x', 'mode': mode},
                )
                await asyncio.sleep(0.01)
                return stack.await_count, compose.await_count

        self.assertEqual(asyncio.run(sent('swarm')), (1, 0))
        self.assertEqual(asyncio.run(sent('compose')), (0, 1))


class SwarmTests(SimpleTestCase):
    def test_should_name_the_closed_port_when_it_cannot_reach_the_manager(self) -> None:
        docker = mock.Mock()
        docker.info.return_value = {'Swarm': {'LocalNodeState': 'inactive'}}
        docker.swarm.join.side_effect = RuntimeError('timeout')

        with mock.patch('socket.create_connection', side_effect=OSError('refused')), self.assertRaises(SwarmUnreachable) as raised:
            Swarm(docker, '').join('10.0.0.1:2377', 'token')

        self.assertIn('could not reach the manager at 10.0.0.1 on port 2377', str(raised.exception))

    def test_should_leave_as_a_worker_and_stay_as_a_manager(self) -> None:
        worker, manager = mock.Mock(), mock.Mock()
        worker.info.return_value = {'Swarm': {'LocalNodeState': 'active', 'ControlAvailable': False}}
        manager.info.return_value = {'Swarm': {'LocalNodeState': 'active', 'ControlAvailable': True}}

        Swarm(worker, '').leave()
        Swarm(manager, '').leave()

        worker.swarm.leave.assert_called_once_with(force=True)
        manager.swarm.leave.assert_not_called()
