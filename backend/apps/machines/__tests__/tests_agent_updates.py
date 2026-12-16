"""Keeping a linked machine's agent up to date: it is asked to replace itself between deploys, or told why not."""

from __future__ import annotations

from unittest import mock

from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from apps.organizations.__tests__.factories import make_academy, make_user

from apps.machines.enums import MachineState
from apps.machines.models import Machine
from apps.machines.services import AgentUpdates, AgentVersion, MachineJoin, MachineLinks, MachinePresence

LOCAL_CACHE = override_settings(
    CACHES={'default': {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache', 'LOCATION': 'agent-updates'}},
    MACHINE_AGENT_IMAGE='ghcr.io/example/blacksmith-machine-agent:latest',
)
SENT = 'apps.machines.services.agent_channel.get_channel_layer'


@LOCAL_CACHE
class AgentUpdatesTests(TestCase):
    def setUp(self) -> None:
        cache.clear()
        self.owner = make_user(email='owner@example.com')
        self.org = make_academy(owner=self.owner, slug='owner-workspace')
        self.layer = mock.Mock(group_send=mock.AsyncMock())
        patcher = mock.patch(SENT, return_value=self.layer)
        patcher.start()
        self.addCleanup(patcher.stop)

    def _machine(self, agent: str, state: str = MachineState.ONLINE) -> Machine:
        _, command = MachineLinks().link(organization=self.org, user=self.owner, name='Box')
        machine, _ = MachineJoin().join(command.rsplit(' ', 1)[-1], {'agent': agent})
        Machine.objects.filter(pk=machine.pk).update(state=state)
        machine.refresh_from_db()
        return machine

    def test_should_ask_an_outdated_agent_at_once_when_it_connects_then_at_most_every_ten_minutes(self) -> None:
        with mock.patch.object(AgentVersion, 'CURRENT', '99'):
            machine = self._machine('4')
            AgentUpdates.offer(machine.pk, now=True)
            AgentUpdates.offer(machine.pk)
            AgentUpdates.offer(machine.pk)

        self.assertEqual(self.layer.group_send.await_count, 1)
        self.assertEqual(self.layer.group_send.await_args.args[1], {'type': 'machine.update', 'image': 'ghcr.io/example/blacksmith-machine-agent:latest'})

    def test_should_say_why_an_agent_cannot_update_now(self) -> None:
        with mock.patch.object(AgentVersion, 'CURRENT', '99'):
            offline = self._machine('4', MachineState.OFFLINE)
            too_old = self._machine('3')
            current = self._machine('99')

            self.assertIn('offline', AgentUpdates.problem(offline))
            self.assertIn('Run the update command on it once', AgentUpdates.problem(too_old))
            self.assertIn('already runs the latest', AgentUpdates.problem(current))
        self.layer.group_send.assert_not_awaited()

    def test_should_update_on_request_or_answer_with_the_reason(self) -> None:
        client = APIClient()
        client.force_authenticate(self.owner)
        with mock.patch.object(AgentVersion, 'CURRENT', '99'):
            ready = self._machine('4')
            current = self._machine('99')
            sent = client.post(f'/api/organizations/{self.org.pk}/machines/{ready.pk}/update/')
            refused = client.post(f'/api/organizations/{self.org.pk}/machines/{current.pk}/update/')

        self.assertEqual((sent.status_code, refused.status_code), (202, 400))
        self.assertIn('latest version', refused.json()['detail'])
        self.layer.group_send.assert_awaited_once()

    def test_should_let_an_outdated_agent_deploy_while_its_protocol_still_matches(self) -> None:
        with mock.patch.object(AgentVersion, 'CURRENT', '99'):
            self.assertTrue(AgentVersion.can_deploy(self._machine(str(AgentVersion.DEPLOYS_FROM))))
            self.assertFalse(AgentVersion.can_deploy(self._machine('2')))
            self.assertFalse(AgentVersion.can_deploy(self._machine('')))


class ReportedAddressTests(TestCase):
    """A server's addresses point where it says it is, not where its connection seemed to come from: that can be a
    proxy of ours in between."""

    def setUp(self) -> None:
        owner = make_user(email='owner@example.com')
        org = make_academy(owner=owner, slug='owner-workspace')
        _, command = MachineLinks().link(organization=org, user=owner, name='Box')
        self.machine, _ = MachineJoin().join(command.rsplit(' ', 1)[-1], {'agent': '4'})
        Machine.objects.filter(pk=self.machine.pk).update(state=MachineState.ONLINE, subdomain='box-1a2b', public_ip='169.58.72.176', dns_record_id='rec-1')
        self.reach = mock.patch('apps.machines.tasks.check_machine_reach.delay').start()
        self.dns = mock.patch('apps.machines.tasks.point_machine_dns.delay').start()
        mock.patch('apps.machines.services.machine_presence.AgentUpdates.offer').start()
        self.addCleanup(mock.patch.stopall)

    def test_should_move_its_addresses_to_where_it_says_it_is(self) -> None:
        MachinePresence.report(self.machine.pk, {'facts': {'agent': '4', 'public_ip': '34.187.112.74'}})

        self.machine.refresh_from_db()
        self.assertEqual(self.machine.public_ip, '34.187.112.74')
        self.dns.assert_called_once_with(str(self.machine.pk))

    def test_should_keep_where_it_says_it_is_over_where_its_connection_comes_from(self) -> None:
        MachinePresence.report(self.machine.pk, {'facts': {'agent': '4', 'public_ip': '34.187.112.74'}})
        MachinePresence.arrived(self.machine.pk, '169.58.72.176')

        self.machine.refresh_from_db()
        self.assertEqual(self.machine.public_ip, '34.187.112.74')

    def test_should_ignore_an_address_that_is_not_on_the_internet(self) -> None:
        MachinePresence.report(self.machine.pk, {'facts': {'agent': '4', 'public_ip': '10.0.0.5'}})
        MachinePresence.report(self.machine.pk, {'facts': {'agent': '4', 'public_ip': 'not an address'}})

        self.machine.refresh_from_db()
        self.assertEqual((self.machine.public_ip, 'public_ip' in self.machine.facts), ('169.58.72.176', False))
        self.dns.assert_not_called()
