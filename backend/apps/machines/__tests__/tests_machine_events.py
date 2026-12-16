"""What a workspace's servers push to the browser: an infrastructure as it stands after one of its servers reports, and
each minute's reading for the charts."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase

from apps.organizations.__tests__.factories import make_academy, make_user

from apps.machines.enums import MachineState
from apps.machines.models import Machine
from apps.machines.services import MachineEvents, MachineLinks, MachinePresence

BUS = 'apps.machines.services.machine_events.RealtimeBus'
FACTS = {'cpus': 4, 'memory_bytes': 8 * 1024**3}
USAGE = {'load': 1.0, 'memory_free_bytes': 6 * 1024**3, 'disk_total_bytes': 100, 'disk_free_bytes': 75, 'containers': 3}


class MachineEventsTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user()
        self.org = make_academy(owner=self.owner)
        self.machine, _ = MachineLinks().link(organization=self.org, user=self.owner, name='Box')
        Machine.objects.filter(pk=self.machine.pk).update(state=MachineState.ONLINE, facts=FACTS)
        patcher = mock.patch(BUS)
        self.bus = patcher.start()
        self.addCleanup(patcher.stop)

    def test_should_push_each_server_as_it_last_reported_and_dropped(self) -> None:
        MachinePresence.report(self.machine.pk, {'usage': USAGE})
        MachinePresence.gone(self.machine.pk)

        sent = [(call.args, call.kwargs['machine']['state'], call.kwargs['machine']['shares']['cpu']) for call in self.bus.infrastructure.publish.call_args_list]
        self.assertEqual(sent, [((self.org.pk, 'node'), 'online', 25.0), ((self.org.pk, 'node'), 'offline', 25.0)])

    def test_should_push_an_infrastructure_whole_when_its_servers_roles_change(self) -> None:
        MachineEvents.infrastructure_changed(self.machine.infrastructure_id)

        args, kwargs = self.bus.infrastructure.publish.call_args
        self.assertEqual((args, [node['id'] for node in kwargs['infrastructure']['nodes']]), ((self.org.pk, 'changed'), [str(self.machine.pk)]))

    def test_should_push_a_point_for_the_charts_only_when_one_is_kept(self) -> None:
        MachinePresence.report(self.machine.pk, {'usage': USAGE})
        MachinePresence.report(self.machine.pk, {'usage': USAGE})

        self.bus.machine_sample.publish.assert_called_once_with(self.org.pk, 'sampled', machine=str(self.machine.pk))
