"""An infrastructure of more than one server: adding one, joining them into a swarm, and taking one out."""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase
from rest_framework.test import APIClient

from apps.organizations.__tests__.factories import make_academy, make_manager, make_user
from apps.organizations.enums import ManagerRole

from apps.machines.enums import DeployMode, MachineState, NodeRole
from apps.machines.errors import MachineRefused
from apps.machines.models import Machine
from apps.machines.services import AgentVersion, Infrastructures, MachineLinks, MainHandover, SwarmMembership

SENT = 'apps.machines.services.agent_channel.AgentChannel.send'


class SwarmTestCase(TestCase):
    def setUp(self) -> None:
        self.owner = make_user()
        self.org = make_academy(owner=self.owner)
        self.manager, _ = MachineLinks().link(organization=self.org, user=self.owner, name='Box 1')
        self._online(self.manager)
        self.infrastructure = self.manager.infrastructure

    @staticmethod
    def _online(machine: Machine, **facts) -> Machine:
        machine.state = MachineState.ONLINE
        machine.facts = {'agent': AgentVersion.CURRENT, **facts}
        machine.save()
        return machine

    def _worker(self, name: str = 'Box 2', **facts) -> Machine:
        machine, _ = MachineLinks().add_node(self.infrastructure, user=self.owner, name=name)
        return self._online(machine, **facts)


class AddingNodesTests(SwarmTestCase):
    def test_should_add_a_server_as_a_worker_and_deploy_as_a_swarm_once_it_joins(self) -> None:
        worker, command = MachineLinks().add_node(self.infrastructure, user=self.owner, name='Box 2')

        self.assertEqual((worker.role, worker.state), (NodeRole.WORKER, MachineState.WAITING))
        self.assertIn('install.sh', command)
        self.assertEqual(Infrastructures.mode(self.infrastructure), DeployMode.COMPOSE)
        self._online(worker)
        self.assertEqual(Infrastructures.mode(self.infrastructure), DeployMode.SWARM)

    def test_should_refuse_while_the_manager_runs_an_older_runner(self) -> None:
        self.manager.facts = {'agent': '8'}
        self.manager.save()
        with self.assertRaises(MachineRefused):
            MachineLinks().add_node(self.infrastructure, user=self.owner, name='Box 2')

    def test_should_add_servers_before_the_manager_connects(self) -> None:
        waiting, _ = MachineLinks().link(organization=self.org, user=self.owner, name='Box 3')

        added, _ = MachineLinks().add_node(waiting.infrastructure, user=self.owner, name='Box 4')

        self.assertEqual((added.role, added.state), (NodeRole.WORKER, MachineState.WAITING))


class JoiningTests(SwarmTestCase):
    def test_should_ask_the_manager_to_let_in_a_worker_not_yet_in_its_swarm(self) -> None:
        worker = self._worker()
        self._worker('Box 3', swarm_node_id='n3', swarm_state='active')

        with patch(SENT) as sent:
            SwarmMembership.reported(worker.pk)

        sent.assert_called_once_with(self.manager.pk, {'type': 'machine.swarm', 'message': {'type': 'swarm_ensure', 'for': [str(worker.pk)]}})

    def test_should_pass_the_join_token_only_to_its_own_workers_and_keep_none(self) -> None:
        worker = self._worker()
        stranger, _ = MachineLinks().link(organization=self.org, user=self.owner, name='Elsewhere')

        with patch(SENT) as sent:
            SwarmMembership.ready(self.manager.pk, {'ok': True, 'for': [str(worker.pk), str(stranger.pk)], 'address': '10.0.0.1:2377', 'token': 'SWMTKN-1'})

        sent.assert_called_once_with(worker.pk, {'type': 'machine.swarm', 'message': {'type': 'swarm_join', 'address': '10.0.0.1:2377', 'token': 'SWMTKN-1'}})
        self.assertFalse(any('SWMTKN' in str(each.facts) + each.swarm_error for each in Machine.objects.all()))

    def test_should_show_why_a_worker_could_not_join_and_clear_it_once_it_does(self) -> None:
        worker = self._worker()

        SwarmMembership.joined(worker.pk, {'ok': False, 'error': 'This server could not reach the manager at 10.0.0.1 on port 2377.'})
        worker.refresh_from_db()
        self.assertIn('port 2377', worker.swarm_error)

        SwarmMembership.joined(worker.pk, {'ok': True, 'node_id': 'n2'})
        worker.refresh_from_db()
        self.assertEqual((worker.swarm_error, worker.facts['swarm_node_id'], worker.facts['swarm_state']), ('', 'n2', 'active'))


class RemovingNodesTests(SwarmTestCase):
    def test_should_refuse_to_remove_the_manager_while_other_servers_remain(self) -> None:
        self._worker()

        with self.assertRaises(MachineRefused):
            MachineLinks.remove(self.manager)

    def test_should_drain_a_worker_on_its_manager_before_removing_it(self) -> None:
        worker = self._worker(swarm_node_id='n2', swarm_state='active')
        worker_id = worker.pk

        with patch(SENT) as sent:
            MachineLinks.remove(worker)

        self.assertEqual(sent.call_args_list[0].args, (self.manager.pk, {'type': 'machine.swarm', 'message': {'type': 'swarm_drain', 'node_id': 'n2'}}))
        self.assertEqual(sent.call_args_list[1].args, (worker_id, {'type': 'machine.removed'}))
        self.assertTrue(Machine.objects.filter(pk=self.manager.pk).exists())


class NodesEndpointTests(SwarmTestCase):
    def test_should_add_a_server_for_an_owner_and_refuse_others(self) -> None:
        client = APIClient()
        url = f'/api/organizations/{self.org.pk}/infrastructures/{self.infrastructure.pk}/nodes/'
        client.force_authenticate(self.owner)
        made = client.post(url, {'name': 'Box 2'}, format='json')

        teacher = make_user(email='teacher@example.com')
        make_manager(self.org, user=teacher, role=ManagerRole.INSTRUCTOR)
        client.force_authenticate(teacher)
        refused = client.post(url, {'name': 'Box 3'}, format='json')

        self.assertEqual(made.status_code, 201)
        self.assertEqual(made.json()['machine']['role'], NodeRole.WORKER)
        self.assertEqual(refused.status_code, 403)


class ManagersTests(SwarmTestCase):
    def _joined(self, name: str, node_id: str) -> Machine:
        return self._worker(name, swarm_node_id=node_id, swarm_state='active')

    def test_should_promote_two_workers_once_three_servers_are_in_the_swarm_and_never_demote_the_main(self) -> None:
        self._joined('Box 2', 'n2')
        with patch(SENT) as sent:
            SwarmMembership.balance(self.infrastructure)
        sent.assert_not_called()

        self._joined('Box 3', 'n3')
        self._joined('Box 4', 'n4')
        with patch(SENT) as sent:
            SwarmMembership.balance(self.infrastructure)

        sent.assert_called_once_with(self.manager.pk, {'type': 'machine.swarm', 'message': {'type': 'swarm_roles', 'promote': ['n2', 'n3'], 'demote': []}})

    def test_should_take_roles_from_the_main_and_demote_back_to_one_manager_with_two_servers(self) -> None:
        second = self._joined('Box 2', 'n2')
        SwarmMembership.roles_set(self.manager.pk, {'roles': {'n2': 'manager'}})
        second.refresh_from_db()
        self.assertEqual(second.role, NodeRole.MANAGER)

        with patch(SENT) as sent:
            SwarmMembership.balance(self.infrastructure)

        sent.assert_called_once_with(self.manager.pk, {'type': 'machine.swarm', 'message': {'type': 'swarm_roles', 'promote': [], 'demote': ['n2']}})


class HandoverTests(SwarmTestCase):
    def setUp(self) -> None:
        super().setUp()
        Machine.objects.filter(pk=self.manager.pk).update(subdomain='box-1-ab12', dns_record_id='rec-1')
        self.manager.refresh_from_db()
        self.next, _ = MachineLinks().add_node(self.infrastructure, user=self.owner, name='Box 2')
        self._online(self.next, swarm_node_id='n2', swarm_state='active')
        Machine.objects.filter(pk=self.next.pk).update(role=NodeRole.MANAGER)
        self.next.refresh_from_db()

    def test_should_copy_what_is_pinned_then_move_the_addresses_and_router_to_the_next_main(self) -> None:
        with patch(SENT) as sent:
            MainHandover.start(self.infrastructure, self.next)
        sent.assert_called_once_with(self.manager.pk, {'type': 'machine.swarm', 'message': {
            'type': 'swarm_handover', 'id': str(self.infrastructure.pk), 'to': 'n2',
        }})

        with patch(SENT) as sent, patch('apps.machines.tasks.point_machine_dns.delay') as pointed:
            MainHandover.finished(self.manager.pk, {'id': str(self.infrastructure.pk), 'ok': True})

        self.infrastructure.refresh_from_db()
        self.next.refresh_from_db()
        self.assertEqual(Infrastructures.node(self.infrastructure), self.next)
        self.assertEqual((self.next.subdomain, self.next.dns_record_id), ('box-1-ab12', 'rec-1'))
        pointed.assert_called_once_with(str(self.next.pk))
        sent.assert_called_once_with(self.next.pk, {'type': 'machine.swarm', 'message': {'type': 'swarm_take_main'}})

    def test_should_keep_the_main_and_say_why_when_the_copy_fails(self) -> None:
        with patch(SENT):
            MainHandover.start(self.infrastructure, self.next)

        MainHandover.finished(self.manager.pk, {'id': str(self.infrastructure.pk), 'ok': False, 'error': 'db could not be moved.'})

        self.infrastructure.refresh_from_db()
        self.assertEqual((self.infrastructure.handing_to, self.infrastructure.handover_error), (None, 'db could not be moved.'))
        self.assertEqual(Infrastructures.node(self.infrastructure), self.manager)

    def test_should_hand_the_main_over_before_removing_it_and_refuse_while_it_is_offline(self) -> None:
        with patch(SENT):
            self.assertFalse(MachineLinks.remove(self.manager))
        self.infrastructure.refresh_from_db()
        self.assertEqual((self.infrastructure.handing_to, self.infrastructure.removes_main), (self.next, True))

        with patch(SENT), patch('apps.machines.tasks.point_machine_dns.delay'), patch('apps.machines.tasks.forget_machine_dns.delay'):
            MainHandover.finished(self.manager.pk, {'id': str(self.infrastructure.pk), 'ok': True})

        self.assertFalse(Machine.objects.filter(pk=self.manager.pk).exists())
        self.assertEqual(list(self.infrastructure.nodes.all()), [self.next])

    def test_should_refuse_a_handover_while_the_main_is_offline_or_to_a_worker(self) -> None:
        worker = self._worker('Box 3', swarm_node_id='n3', swarm_state='active')
        with self.assertRaisesMessage(MachineRefused, 'not a manager'):
            MainHandover.start(self.infrastructure, worker)

        Machine.objects.filter(pk=self.manager.pk).update(state=MachineState.OFFLINE)
        with self.assertRaisesMessage(MachineRefused, 'is offline'):
            MainHandover.start(self.infrastructure, self.next)

    def test_should_start_from_the_endpoint_for_an_owner(self) -> None:
        client = APIClient()
        client.force_authenticate(self.owner)

        with patch(SENT):
            started = client.post(f'/api/organizations/{self.org.pk}/infrastructures/{self.infrastructure.pk}/main/', {'machine': str(self.next.pk)}, format='json')

        self.assertEqual(started.status_code, 202)
        self.assertEqual(started.json()['handing_to'], str(self.next.pk))
