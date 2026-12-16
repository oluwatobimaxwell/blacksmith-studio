"""A ticket's sandboxes as its page shows them, and the readings of a working one."""

from __future__ import annotations

import threading
from unittest.mock import patch

from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from services.developer.container import ContainerStats

from apps.sprints.models import Task

from apps.sandboxes.enums import OperationKind, SandboxState
from apps.sandboxes.models import Sandbox, SandboxOperation
from apps.sandboxes.services import MachineWatch, SandboxMachines, SandboxService
from apps.sandboxes.__tests__._factories import seed_task

STATS = ContainerStats(
    cpu_percent=42.0, cpus=2.0, memory_bytes=1, memory_limit_bytes=2,
    network_in_bytes=3, network_out_bytes=4, processes=5,
)
READING = {'at': '2026-09-25T10:00:00+00:00', **STATS.as_dict()}


def _sandbox(task, **fields) -> Sandbox:
    return Sandbox.objects.create(
        project=task.sprint.project, task=task, container_id='c1', endpoint='http://bsx:8766', **fields,
    )


class SnapshotTests(TestCase):
    def setUp(self) -> None:
        self.task = seed_task()

    def test_should_list_the_tickets_sandboxes_newest_first(self) -> None:
        old = _sandbox(self.task, state=SandboxState.FINISHED)
        new = _sandbox(self.task, state=SandboxState.READY)
        _sandbox(Task.objects.create(sprint=self.task.sprint, title='Another', code='ATL-8'), state=SandboxState.READY)

        machines = SandboxMachines().snapshot(self.task)['machines']

        self.assertEqual([one['id'] for one in machines], [str(new.pk), str(old.pk)])

    def test_should_say_what_work_holds_a_sandbox(self) -> None:
        record = _sandbox(self.task, state=SandboxState.READY)
        SandboxOperation.objects.create(sandbox=record, kind=OperationKind.IMPLEMENT)

        [machine] = SandboxMachines().snapshot(self.task)['machines']

        self.assertEqual(machine['busy_with'], OperationKind.IMPLEMENT)

    def test_should_say_nothing_holds_one_waiting_between_runs(self) -> None:
        record = _sandbox(self.task, state=SandboxState.READY)
        SandboxOperation.objects.create(sandbox=record, kind=OperationKind.IMPLEMENT, ended_at='2026-09-25T10:00Z')

        [machine] = SandboxMachines().snapshot(self.task)['machines']

        self.assertIsNone(machine['busy_with'])

    def test_should_carry_the_last_reading_of_a_live_one_only(self) -> None:
        _sandbox(self.task, state=SandboxState.FINISHED)
        _sandbox(self.task, state=SandboxState.READY)

        with patch('apps.sandboxes.services.machines.MachineReading.last', return_value=READING):
            live, ended = SandboxMachines().snapshot(self.task)['machines']

        self.assertEqual(live['reading']['cpu_percent'], 42.0)
        self.assertIsNone(ended['reading'])

    def test_should_be_served_for_the_ticket(self) -> None:
        _sandbox(self.task, state=SandboxState.READY)
        client = APIClient()
        client.force_authenticate(self.task.sprint.project.user)

        answer = client.get(f'/api/tasks/{self.task.pk}/sandboxes/')

        self.assertEqual(answer.status_code, 200)
        self.assertEqual(len(answer.json()['machines']), 1)


class LeaseTests(TestCase):
    def setUp(self) -> None:
        self.task = seed_task()
        self.record = _sandbox(self.task, state=SandboxState.READY)

    def test_should_tell_the_page_when_work_takes_a_sandbox_and_lets_it_go(self) -> None:
        with patch.object(SandboxMachines, 'publish') as publish:
            operation = SandboxService._lease(self.record, OperationKind.REVIEW, '')
            SandboxService._close(operation)

        self.assertEqual(publish.call_count, 2)

    def test_should_watch_the_machine_only_while_work_holds_it(self) -> None:
        with patch.object(MachineWatch, 'start') as start, patch.object(MachineWatch, 'stop') as stop:
            operation = SandboxService._lease(self.record, OperationKind.REVIEW, '')
            start.assert_called_once_with(self.record)
            stop.assert_not_called()

            SandboxService._close(operation)

        stop.assert_called_once_with(self.record.pk)


class _Engine:
    def __init__(self) -> None:
        self.read = threading.Event()

    def stats(self, handle):
        self.read.set()
        return STATS


class WatchTests(TestCase):
    def setUp(self) -> None:
        self.task = seed_task()
        self.record = _sandbox(self.task, state=SandboxState.READY)

    @override_settings(SANDBOX_WATCH_SECONDS=1)
    def test_should_send_readings_until_stopped(self) -> None:
        engine = _Engine()
        sent = threading.Event()
        with patch('services.developer.container.ContainerEngine.default', return_value=engine), \
                patch('apps.sandboxes.services.machine_watch.MachineReading.send', side_effect=lambda **_: sent.set()) as send:
            MachineWatch().start(self.record)
            self.assertTrue(sent.wait(5))
            MachineWatch().stop(self.record.pk)

        self.assertEqual(send.call_args.kwargs['sandbox_id'], str(self.record.pk))
        self.assertEqual(send.call_args.kwargs['stats'], STATS)

    def test_should_not_watch_when_readings_are_off(self) -> None:
        with patch('services.developer.container.ContainerEngine.default') as default:
            MachineWatch().start(self.record)

        default.assert_not_called()
        self.assertNotIn(str(self.record.pk), MachineWatch._stops)
