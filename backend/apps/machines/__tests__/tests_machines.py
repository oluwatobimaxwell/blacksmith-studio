"""Linking a workspace's machines: the command, joining, the agent's connection, and taking one away."""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

from channels.testing import WebsocketCommunicator
from django.test import TestCase, TransactionTestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from apps.organizations.__tests__.factories import make_academy, make_manager, make_user
from apps.organizations.enums import ManagerRole

from apps.machines.enums import MachineState
from apps.machines.models import Machine
from apps.machines.services import AgentVersion, MachineJoin, MachineLinks, MachinePresence, MachineReach

FACTS = {'os': 'Ubuntu 24.04', 'arch': 'x86_64', 'cpus': 4, 'memory_bytes': 8 * 1024**3, 'docker': '27.1.1', 'agent': '1'}


def _token(command: str) -> str:
    return command.rsplit(' ', 1)[-1]


class LinkingTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user()
        self.org = make_academy(owner=self.owner)

    def _link(self, name: str = 'Staging box') -> tuple[Machine, str]:
        return MachineLinks().link(organization=self.org, user=self.owner, name=name)

    def test_should_give_a_command_that_runs_the_install_script_with_a_one_time_token(self) -> None:
        machine, command = self._link()

        self.assertEqual(machine.state, MachineState.WAITING)
        self.assertRegex(command, r'^curl -fsSL https?://\S+/api/machines/install\.sh \| sh -s -- \S{40,}$')
        self.assertNotIn(_token(command), machine.join_token_hash)

    def test_should_join_once_for_a_secret_and_keep_what_the_machine_is(self) -> None:
        machine, command = self._link()

        joined, secret = MachineJoin().join(_token(command), {**FACTS, 'evil': 'x' * 10_000})
        again = MachineJoin().join(_token(command), FACTS)

        self.assertEqual((joined.pk, joined.state), (machine.pk, MachineState.OFFLINE))
        self.assertEqual(joined.facts['cpus'], 4)
        self.assertNotIn('evil', joined.facts)
        self.assertIsNone(again)
        self.assertEqual(MachinePresence.authenticate(secret).pk, machine.pk)

    def test_should_refuse_a_token_that_has_run_out(self) -> None:
        machine, command = self._link()
        Machine.objects.filter(pk=machine.pk).update(join_expires_at=timezone.now() - timedelta(minutes=1))

        self.assertIsNone(MachineJoin().join(_token(command), FACTS))

    def test_should_stop_the_old_command_when_a_new_one_is_made(self) -> None:
        machine, first = self._link()
        second = MachineLinks().command(machine)

        self.assertIsNone(MachineJoin().join(_token(first), FACTS))
        self.assertIsNotNone(MachineJoin().join(_token(second), FACTS))

    def test_should_show_a_machine_offline_once_it_has_gone_quiet(self) -> None:
        machine, command = self._link()
        MachineJoin().join(_token(command), FACTS)
        MachinePresence.report(machine.pk, {'type': 'report', 'usage': {'load': 0.4, 'disk_free_bytes': 10**10}})
        machine.refresh_from_db()
        self.assertEqual((machine.state, machine.usage['load']), (MachineState.ONLINE, 0.4))

        MachinePresence.report(machine.pk, {'containers': [
            {'id': 'abc', 'name': 'shop-app', 'group': 'shop', 'group_kind': 'preview', 'ports': ['80→8080/tcp'], 'evil': 'x'},
            'not a container',
        ]})
        machine.refresh_from_db()
        self.assertEqual([(each['name'], each['group'], each['ports']) for each in machine.containers], [('shop-app', 'shop', ['80→8080/tcp'])])
        self.assertNotIn('evil', machine.containers[0])

        Machine.objects.filter(pk=machine.pk).update(last_seen_at=timezone.now() - timedelta(minutes=5))
        MachinePresence.sweep()

        machine.refresh_from_db()
        self.assertEqual(machine.state, MachineState.OFFLINE)


class ReachTests(TestCase):
    def setUp(self) -> None:
        owner = make_user()
        machine, command = MachineLinks().link(organization=make_academy(owner=owner), user=owner, name='Box')
        self.machine, _ = MachineJoin().join(_token(command), FACTS)

    def test_should_try_ports_80_and_443_on_a_public_address(self) -> None:
        self.machine.public_ip = '93.184.216.34'
        tried = []

        def opens(address, timeout):
            tried.append(address)
            if address[1] == 443:
                raise OSError('refused')
            return __import__('contextlib').nullcontext()

        with patch('socket.create_connection', side_effect=opens):
            reach = MachineReach().check(self.machine)

        self.assertEqual((reach['http'], reach['https']), (True, False))
        self.assertEqual(tried, [('93.184.216.34', 80), ('93.184.216.34', 443)])

    def test_should_never_try_a_private_address(self) -> None:
        self.machine.public_ip = '10.0.0.5'

        with patch('socket.create_connection') as dial:
            reach = MachineReach().check(self.machine)

        dial.assert_not_called()
        self.assertEqual((reach['http'], reach['https']), (False, False))


class EndpointTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user()
        self.org = make_academy(owner=self.owner)
        self.client = APIClient()
        self.client.force_authenticate(self.owner)
        self.url = f'/api/organizations/{self.org.pk}/machines/'

    def test_should_link_list_rename_and_remove_for_an_owner(self) -> None:
        made = self.client.post(self.url, {'name': 'Staging box'}, format='json')
        machine_id = made.json()['machine']['id']

        listed = self.client.get(self.url).json()
        renamed = self.client.patch(f'{self.url}{machine_id}/', {'name': 'Preview box'}, format='json')
        with patch('apps.machines.services.agent_channel.get_channel_layer', return_value=None):
            removed = self.client.delete(f'{self.url}{machine_id}/')

        self.assertEqual(made.status_code, 201)
        self.assertIn('install.sh | sh -s --', made.json()['command'])
        self.assertEqual([each['name'] for each in listed], ['Staging box'])
        self.assertEqual(renamed.json()['name'], 'Preview box')
        self.assertEqual(removed.status_code, 204)
        self.assertFalse(Machine.objects.exists())

    def test_should_say_which_machines_run_an_older_agent_and_how_to_update_them(self) -> None:
        command = self.client.post(self.url, {'name': 'Old box'}, format='json').json()['command']
        MachineJoin().join(_token(command), {**FACTS, 'agent': '1'})
        current = self.client.post(self.url, {'name': 'New box'}, format='json').json()['command']
        MachineJoin().join(_token(current), {**FACTS, 'agent': AgentVersion.CURRENT})

        listed = {each['name']: each for each in self.client.get(self.url).json()}

        self.assertTrue(listed['Old box']['is_outdated'])
        self.assertTrue(listed['Old box']['update_command'].endswith('install.sh | sh -s -- update'))
        self.assertEqual((listed['New box']['is_outdated'], listed['New box']['update_command']), (False, ''))

    def test_should_refuse_a_manager_who_is_not_an_owner_or_admin(self) -> None:
        teacher = make_user(email='teacher@example.com')
        make_manager(self.org, user=teacher, role=ManagerRole.INSTRUCTOR)
        self.client.force_authenticate(teacher)

        self.assertEqual(self.client.get(self.url).status_code, 403)

    def test_should_join_through_the_agent_endpoint_and_serve_the_install_script(self) -> None:
        command = self.client.post(self.url, {'name': 'Staging box'}, format='json').json()['command']
        anonymous = APIClient()

        joined = anonymous.post('/api/machines/join/', {'token': _token(command), 'facts': FACTS}, format='json')
        refused = anonymous.post('/api/machines/join/', {'token': _token(command)}, format='json')
        script = anonymous.get('/api/machines/install.sh')

        self.assertEqual(joined.status_code, 200)
        self.assertTrue(joined.json()['secret'])
        self.assertEqual(refused.status_code, 403)
        self.assertIn('docker run -d', script.content.decode())
        self.assertIn('{{.DockerRootDir}}', script.content.decode())
        # Linking again keeps the ports the runner before it gave its router.
        self.assertIn('HTTP_PORT="${BLACKSMITH_HTTP_PORT:-$(before BLACKSMITH_HTTP_PORT)}"', script.content.decode())
        self.assertIn('{{range .Config.Env}}', script.content.decode())


@override_settings(CHANNEL_LAYERS={'default': {'BACKEND': 'channels.layers.InMemoryChannelLayer'}})
class AgentConnectionTests(TransactionTestCase):
    def setUp(self) -> None:
        owner = make_user()
        self.org = make_academy(owner=owner)
        machine, command = MachineLinks().link(organization=self.org, user=owner, name='Staging box')
        self.machine, self.secret = MachineJoin().join(_token(command), FACTS)

    async def _connect(self, secret: str) -> tuple[WebsocketCommunicator, bool]:
        from config.asgi import application

        headers = [(b'authorization', f'Bearer {secret}'.encode()), (b'x-forwarded-for', b'1.2.3.4, 93.184.216.34')]
        communicator = WebsocketCommunicator(application, '/ws/machines/agent/', headers=headers)
        connected, _ = await communicator.connect()
        return communicator, connected

    async def test_should_take_reports_and_tell_the_agent_when_it_is_removed(self) -> None:
        from asgiref.sync import sync_to_async

        checking = patch('apps.machines.tasks.check_machine_reach.delay')
        checked = checking.start()
        self.addCleanup(checking.stop)
        communicator, connected = await self._connect(self.secret)
        self.assertTrue(connected)
        self.assertEqual((await communicator.receive_json_from())['type'], 'welcome')
        await communicator.send_json_to({'type': 'report', 'facts': FACTS, 'usage': {'load': 1.5}})
        await communicator.send_json_to({'type': 'report', 'usage': {'load': 1.5}})
        await communicator.receive_nothing(timeout=0.3)
        machine = await sync_to_async(Machine.objects.get)(pk=self.machine.pk)
        self.assertEqual((machine.state, machine.public_ip), (MachineState.ONLINE, '93.184.216.34'))
        checked.assert_called_once_with(str(self.machine.pk))

        await sync_to_async(MachineLinks.remove)(await sync_to_async(Machine.objects.get)(pk=self.machine.pk))

        self.assertEqual(await communicator.receive_json_from(), {'type': 'removed'})
        await communicator.disconnect()

    async def test_should_refuse_an_unknown_secret(self) -> None:
        communicator, connected = await self._connect('not-a-secret')

        self.assertFalse(connected)
