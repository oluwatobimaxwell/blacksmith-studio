"""A machine's readings over time: one a minute kept from its reports, and its graph for a span."""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.organizations.__tests__.factories import make_academy, make_user

from apps.machines.enums import MachineState
from apps.machines.models import Machine, MachineSample
from apps.machines.services import MachineLinks, MachinePresence, MachineSamples

FACTS = {'cpus': 4, 'memory_bytes': 8 * 1024**3}
USAGE = {'load': 1.0, 'memory_free_bytes': 6 * 1024**3, 'disk_total_bytes': 100, 'disk_free_bytes': 75, 'containers': 3}


class MachineSamplesTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user()
        self.org = make_academy(owner=self.owner)
        self.machine, _ = MachineLinks().link(organization=self.org, user=self.owner, name='Box')
        Machine.objects.filter(pk=self.machine.pk).update(state=MachineState.ONLINE, facts=FACTS)

    def test_should_keep_one_reading_a_minute_as_shares_out_of_100(self) -> None:
        MachinePresence.report(self.machine.pk, {'usage': USAGE})
        MachinePresence.report(self.machine.pk, {'usage': USAGE})

        sample = MachineSample.objects.get(machine=self.machine)
        self.assertEqual((sample.cpu, sample.memory, sample.disk, sample.containers), (25.0, 25.0, 25.0, 3))

    def test_should_average_each_step_and_leave_gaps_where_it_was_quiet(self) -> None:
        now = timezone.now()
        for minutes_ago, cpu in ((3, 10.0), (3, 30.0)):
            MachineSample.objects.create(machine=self.machine, taken_at=now - timedelta(minutes=minutes_ago, seconds=10), cpu=cpu)

        points = MachineSamples.graph(self.machine, '1h')

        self.assertEqual(len(points), 60)
        self.assertEqual([point['cpu'] for point in points if point['cpu'] is not None], [20.0])
        self.assertIsNone(points[-1]['cpu'])

    def test_should_forget_readings_past_a_week(self) -> None:
        MachineSample.objects.create(machine=self.machine, taken_at=timezone.now() - timedelta(days=8), cpu=1)
        MachineSample.objects.create(machine=self.machine, taken_at=timezone.now(), cpu=1)

        self.assertEqual(MachineSamples.prune(), 1)
        self.assertEqual(MachineSample.objects.count(), 1)

    def test_should_serve_the_graph_of_a_span_to_the_workspace_owner(self) -> None:
        client = APIClient()
        client.force_authenticate(self.owner)
        url = f'/api/organizations/{self.org.pk}/machines/{self.machine.pk}/metrics/'

        day = client.get(url, {'span': '24h'})
        wrong = client.get(url, {'span': '1y'})

        self.assertEqual(day.status_code, 200)
        self.assertEqual((day.data['span'], len(day.data['points'])), ('24h', 96))
        self.assertEqual(wrong.status_code, 400)

    def test_should_list_each_machine_with_how_busy_it_is_now(self) -> None:
        Machine.objects.filter(pk=self.machine.pk).update(usage=USAGE)
        client = APIClient()
        client.force_authenticate(self.owner)

        listed = client.get(f'/api/organizations/{self.org.pk}/machines/').data[0]

        self.assertEqual(listed['shares'], {'cpu': 25.0, 'memory': 25.0, 'disk': 25.0, 'containers': 3})

    def test_should_refuse_the_graph_to_someone_outside_the_workspace(self) -> None:
        client = APIClient()
        client.force_authenticate(make_user(email='stranger@example.com'))

        response = client.get(f'/api/organizations/{self.org.pk}/machines/{self.machine.pk}/metrics/')

        self.assertIn(response.status_code, (403, 404))
