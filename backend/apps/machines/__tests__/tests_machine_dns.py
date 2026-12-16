"""A server's addresses kept pointed at where it is, and let go when it is removed."""

from __future__ import annotations

from unittest.mock import Mock, patch

from django.test import TestCase, override_settings

from apps.organizations.__tests__.factories import make_academy, make_user

from apps.machines.models import Machine
from apps.machines.services import MachineDns, MachineLinks, MachinePresence


@override_settings(MACHINE_DOMAIN='example.dev')
class MachineDnsTests(TestCase):
    def setUp(self) -> None:
        owner = make_user()
        self.machine, _ = MachineLinks().link(organization=make_academy(owner=owner), user=owner, name='Box')
        Machine.objects.filter(pk=self.machine.pk).update(subdomain='box-1a2b', public_ip='93.184.216.34')
        self.machine.refresh_from_db()
        self.client_ = Mock(**{'create_a.return_value': 'rec-1', 'find_a.return_value': ''})

    def test_should_make_the_wildcard_record_once_then_move_it(self) -> None:
        MachineDns(self.client_).point(self.machine)
        self.machine.refresh_from_db()
        self.machine.public_ip = '93.184.216.35'
        MachineDns(self.client_).point(self.machine)

        self.client_.create_a.assert_called_once_with('*.box-1a2b.example.dev', '93.184.216.34')
        self.client_.point.assert_called_once_with('rec-1', '93.184.216.35')

    def test_should_leave_a_private_address_or_a_server_without_a_name_alone(self) -> None:
        self.machine.public_ip = '192.168.1.5'
        MachineDns(self.client_).point(self.machine)
        self.machine.public_ip, self.machine.subdomain = '93.184.216.34', None
        MachineDns(self.client_).point(self.machine)

        self.client_.create_a.assert_not_called()

    def test_should_take_over_a_record_already_made_rather_than_make_a_second(self) -> None:
        self.client_.find_a.return_value = 'rec-old'

        MachineDns(self.client_).point(self.machine)

        self.client_.create_a.assert_not_called()
        self.client_.point.assert_called_once_with('rec-old', '93.184.216.34')
        self.machine.refresh_from_db()
        self.assertEqual(self.machine.dns_record_id, 'rec-old')

    def test_should_make_a_missing_record_when_the_server_connects(self) -> None:
        with patch('apps.machines.tasks.point_machine_dns.delay') as pointing, \
                patch('apps.machines.services.machine_presence.AgentUpdates.offer'):
            MachinePresence.report(self.machine.pk, {'facts': {'agent': '4'}})
            Machine.objects.filter(pk=self.machine.pk).update(dns_record_id='rec-1')
            MachinePresence.report(self.machine.pk, {'facts': {'agent': '4'}})

        pointing.assert_called_once_with(str(self.machine.pk))

    def test_should_point_again_only_when_a_named_server_comes_back_from_elsewhere(self) -> None:
        Machine.objects.filter(pk=self.machine.pk).update(dns_record_id='rec-1')
        with patch('apps.machines.tasks.check_machine_reach.delay'), \
                patch('apps.machines.tasks.point_machine_dns.delay') as pointing:
            MachinePresence.arrived(self.machine.pk, '93.184.216.34')
            MachinePresence.arrived(self.machine.pk, '93.184.216.99')

        pointing.assert_called_once_with(str(self.machine.pk))

    def test_should_let_the_record_go_when_the_server_is_removed(self) -> None:
        Machine.objects.filter(pk=self.machine.pk).update(dns_record_id='rec-1')
        self.machine.refresh_from_db()

        with patch('apps.machines.tasks.forget_machine_dns.delay') as forgetting:
            MachineLinks.remove(self.machine)

        forgetting.assert_called_once_with('rec-1')
