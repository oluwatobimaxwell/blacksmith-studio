"""The agent's own reading of its machine, where it connects, and keeping its secret."""

from __future__ import annotations

import asyncio
import tempfile
from pathlib import Path
from unittest import mock

from django.test import SimpleTestCase

from services.machine_agent.agent.config import AgentConfig
from services.machine_agent.agent.container_replacement import ContainerReplacement
from services.machine_agent.agent.machine_containers import MachineContainers
from services.machine_agent.agent.machine_facts import MachineFacts
from services.machine_agent.agent.secret_file import SecretFile
from services.machine_agent.agent.public_address import PublicAddress
from services.machine_agent.agent.self_update import SelfUpdate

INFO = {
    'OperatingSystem': 'Ubuntu 24.04.1 LTS', 'KernelVersion': '6.8.0', 'Architecture': 'x86_64', 'Name': 'box-1',
    'MachineVersion': '27.3.1', 'NCPU': 4, 'MemTotal': 8 * 1024**3, 'ContainersRunning': 3,
}


class MachineFactsTests(SimpleTestCase):
    def setUp(self) -> None:
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.proc = Path(folder.name)
        (self.proc / 'loadavg').write_text('0.52 0.40 0.30 1/200 999\n')
        (self.proc / 'meminfo').write_text('MemTotal:  8000000 kB\nMemAvailable:  2000000 kB\n')
        self.docker = mock.Mock(**{'info.return_value': INFO})

    def test_should_say_what_the_machine_is(self) -> None:
        address = mock.Mock(**{'find.return_value': '34.187.112.74'})
        facts = MachineFacts(self.docker, Path('/nowhere'), self.proc, address=address).facts()

        self.assertEqual((facts['os'], facts['cpus'], facts['docker'], facts['hostname']), ('Ubuntu 24.04.1 LTS', 4, '27.3.1', 'box-1'))
        self.assertEqual(facts['public_ip'], '34.187.112.74')

    def test_should_say_what_it_uses_from_the_hosts_kernel_and_its_docker_disk(self) -> None:
        usage = MachineFacts(self.docker, self.proc, self.proc).usage()

        self.assertEqual((usage['load'], usage['memory_free_bytes'], usage['containers']), (0.52, 2000000 * 1024, 3))
        self.assertGreater(usage['disk_total_bytes'], 0)

    def test_should_leave_out_what_it_cannot_read(self) -> None:
        usage = MachineFacts(self.docker, Path('/nowhere'), Path('/nowhere')).usage()

        self.assertEqual(usage, {'containers': 3})


class AgentConfigTests(SimpleTestCase):
    def test_should_connect_securely_where_the_api_is_secure(self) -> None:
        secure = AgentConfig(url='https://api.example.com', join_token='', data=Path('/data'), docker_root=Path('/r'))
        local = AgentConfig(url='http://backend:8000', join_token='', data=Path('/data'), docker_root=Path('/r'))

        self.assertEqual(secure.socket_url, 'wss://api.example.com/ws/machines/agent/')
        self.assertEqual(local.socket_url, 'ws://backend:8000/ws/machines/agent/')


class SecretFileTests(SimpleTestCase):
    def test_should_keep_the_secret_for_its_owner_alone_and_forget_it(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            secret = SecretFile(Path(folder))
            secret.write('s3cret')

            self.assertEqual(secret.read(), 's3cret')
            self.assertEqual((Path(folder) / 'secret').stat().st_mode & 0o777, 0o600)
            secret.forget()
            self.assertEqual(secret.read(), '')


def _container(cid: str, name: str, labels: dict, status: str = 'running', ports: dict | None = None, **attrs) -> mock.Mock:
    container = mock.Mock(id=cid, attrs={
        'Config': {'Labels': labels, 'Image': f'{name}:latest'},
        'State': {'Status': status, 'StartedAt': '2026-11-17T08:00:00Z'},
        'Created': '2026-11-17T07:00:00Z',
        'NetworkSettings': {'Ports': ports or {}},
        **attrs,
    })
    container.name = name
    return container


class MachineContainersTests(SimpleTestCase):
    def test_should_group_each_container_by_its_preview_compose_project_or_stack(self) -> None:
        docker = mock.Mock(**{'containers.list.return_value': [
            _container('a' * 64, 'shop-app', {'blacksmith.preview.host': 'shop.preview.example.com', 'blacksmith.preview.service': 'web'}),
            _container('b' * 64, 'api-db-1', {'com.docker.compose.project': 'api', 'com.docker.compose.service': 'db'},
                       ports={'5432/tcp': [{'HostPort': '5432'}], '8080/tcp': None}),
            _container('c' * 64, 'loose', {}, status='exited'),
            _container('d' * 64, 'blacksmith-machine', {}),
        ]})

        listed = {each['name']: each for each in MachineContainers(docker, own_id='dddddddddddd').list()}

        self.assertEqual((listed['shop-app']['group_kind'], listed['shop-app']['group'], listed['shop-app']['service']),
                         ('preview', 'shop.preview.example.com', 'web'))
        self.assertEqual((listed['api-db-1']['group'], listed['api-db-1']['ports']), ('api', ['5432→5432/tcp']))
        self.assertEqual(listed['api-db-1']['exposed'], ['5432/tcp', '8080/tcp'])
        self.assertEqual((listed['loose']['group_kind'], listed['loose']['state']), ('other', 'exited'))
        self.assertEqual(listed['blacksmith-machine']['group_kind'], 'agent')
        self.assertEqual(len(listed['shop-app']['id']), 12)

    def test_should_say_where_a_port_is_open_and_what_a_container_can_reach_on_the_machine(self) -> None:
        docker = mock.Mock(**{'containers.list.return_value': [
            _container('a' * 64, 'db', {}, ports={'5432/tcp': [{'HostIp': '0.0.0.0', 'HostPort': '5432'}, {'HostIp': '::', 'HostPort': '5432'}],
                                                  '6379/tcp': [{'HostIp': '127.0.0.1', 'HostPort': '6379'}]},
                       HostConfig={'Privileged': True}, Mounts=[{'Source': '/var/run/docker.sock'}]),
            _container('b' * 64, 'web', {}),
        ]})

        listed = {each['name']: each for each in MachineContainers(docker).list()}

        self.assertEqual(listed['db']['ports'], ['127.0.0.1:6379→6379/tcp', '5432→5432/tcp'])
        self.assertEqual((listed['db']['privileged'], listed['db']['docker_socket']), (True, True))
        self.assertEqual((listed['web']['privileged'], listed['web']['docker_socket']), (False, False))


class SelfUpdateTests(SimpleTestCase):
    def test_should_pull_the_image_then_start_a_helper_to_replace_this_container(self) -> None:
        docker = mock.Mock(**{'containers.list.return_value': []})

        async def asked() -> None:
            SelfUpdate(docker).handle({'type': 'update', 'image': 'agent:5'}, is_busy=False)
            await asyncio.sleep(0.05)

        with mock.patch('socket.gethostname', return_value='abc123'):
            asyncio.run(asked())

        docker.images.pull.assert_called_once_with('agent:5')
        run = docker.containers.run.call_args
        self.assertEqual((run.args, run.kwargs['command'], run.kwargs['name']), (('agent:5',), ['python', '-m', 'agent.replace', 'abc123', 'agent:5'], 'blacksmith-machine-updater'))

    def test_should_not_update_in_the_middle_of_a_deploy(self) -> None:
        docker = mock.Mock()

        async def asked() -> None:
            SelfUpdate(docker).handle({'type': 'update', 'image': 'agent:5'}, is_busy=True)
            await asyncio.sleep(0)

        asyncio.run(asked())

        docker.images.pull.assert_not_called()


class ContainerReplacementTests(SimpleTestCase):
    def _old(self) -> mock.Mock:
        old = mock.Mock(attrs={
            'Config': {'Env': ['BLACKSMITH_URL=https://api.example', 'PATH=/usr/bin']},
            'HostConfig': {'Binds': ['blacksmith-machine:/data', '/var/run/docker.sock:/var/run/docker.sock'], 'RestartPolicy': {'Name': 'unless-stopped'}},
        })
        old.name = 'blacksmith-machine'
        return old

    def test_should_start_the_new_one_with_the_same_settings_and_let_the_old_one_go(self) -> None:
        old = self._old()
        new = mock.Mock(status='running')
        docker = mock.Mock(**{'containers.get.return_value': old, 'containers.run.return_value': new})

        with mock.patch('services.machine_agent.agent.container_replacement.SETTLE_SECONDS', 0):
            ContainerReplacement(docker).run('abc123', 'agent:5')

        kwargs = docker.containers.run.call_args.kwargs
        self.assertEqual((kwargs['name'], kwargs['environment'], kwargs['volumes']), ('blacksmith-machine', ['BLACKSMITH_URL=https://api.example'], ['blacksmith-machine:/data', '/var/run/docker.sock:/var/run/docker.sock']))
        old.remove.assert_called_once()

    def test_should_put_the_old_one_back_when_the_new_one_does_not_run(self) -> None:
        old = self._old()
        new = mock.Mock(status='exited')
        docker = mock.Mock(**{'containers.get.return_value': old, 'containers.run.return_value': new})

        with mock.patch('services.machine_agent.agent.container_replacement.SETTLE_SECONDS', 0):
            ContainerReplacement(docker).run('abc123', 'agent:5')

        new.remove.assert_called_once_with(force=True)
        old.rename.assert_called_with('blacksmith-machine')
        old.start.assert_called_once()
        old.remove.assert_not_called()


class PublicAddressTests(SimpleTestCase):
    def _answer(self, text: str) -> mock.MagicMock:
        response = mock.MagicMock()
        response.__enter__.return_value.read.return_value = text.encode()
        return response

    def test_should_read_the_address_cloudflare_saw(self) -> None:
        with mock.patch.dict('os.environ', {}, clear=False), mock.patch('urllib.request.urlopen', return_value=self._answer('fl=1\nip=34.187.112.74\nts=1\n')):
            self.assertEqual(PublicAddress().find(), '34.187.112.74')

    def test_should_take_one_named_outright_and_refuse_a_private_one(self) -> None:
        with mock.patch.dict('os.environ', {'BLACKSMITH_PUBLIC_IP': '34.187.112.74'}):
            self.assertEqual(PublicAddress().find(), '34.187.112.74')
        with mock.patch.dict('os.environ', {'BLACKSMITH_PUBLIC_IP': '10.0.0.5'}):
            self.assertEqual(PublicAddress().find(), '')

    def test_should_say_nothing_when_it_cannot_ask(self) -> None:
        with mock.patch('urllib.request.urlopen', side_effect=OSError('offline')):
            self.assertEqual(PublicAddress().find(), '')
