"""Writes racing a switch between Sprints and Flow, on two real connections: each waits behind the switch's work fence
and then runs by the mode the switch left, so no open ticket keeps an old mode's status or sits on a closed sprint."""

from __future__ import annotations

import threading

from django.db import connection, transaction
from django.test import TransactionTestCase

from apps.projects.models import DeliveryMode
from apps.sprints.models import SprintStatus, Task, TaskStatus
from apps.sprints.flow.__tests__._flow_setup import FlowSetup
from apps.sprints.flow.services import DeliverySwitch
from apps.sprints.services import TaskService
from apps.sprints.services.__tests__._factories import seed_sprint
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.work_fence import WorkFence

#: Long enough for a write to have gone ahead were it not held behind the fence.
WAIT = 0.5


class WorkFenceRaceTests(FlowSetup, TransactionTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.people(1)
        self.project.delivery_mode = DeliveryMode.SPRINT
        self.project.save(update_fields=['delivery_mode'])
        self.running = seed_sprint(self.project, number=1, status=SprintStatus.ACTIVE, name='Payments')

    def race(self, write):
        """The switch holds the fence, `write` starts on its own connection and must wait, then the switch runs and
        commits. Returns what `write` returned or raised."""
        held, release, outcome = threading.Event(), threading.Event(), {}
        preview = DeliverySwitch().preview(user=self.owner, project=self.project)

        def switching() -> None:
            try:
                with transaction.atomic():
                    WorkFence.hold(self.project.pk)
                    held.set()
                    release.wait(5)
                    DeliverySwitch().switch(
                        actor=self.actor, project=self.project, to=preview.to, revision=preview.revision
                    )
            finally:
                connection.close()

        def writing() -> None:
            try:
                with transaction.atomic():
                    outcome['value'] = write()
            except Exception as exc:  # noqa: BLE001 - the outcome under test
                outcome['error'] = exc
            finally:
                connection.close()

        switch = threading.Thread(target=switching)
        switch.start()
        held.wait(5)
        writer = threading.Thread(target=writing)
        writer.start()
        writer.join(WAIT)
        self.assertTrue(writer.is_alive(), 'the write went ahead while the switch held the fence')
        release.set()
        switch.join(10)
        writer.join(10)
        return outcome

    def test_should_refuse_a_ticket_for_a_sprint_the_switch_to_flow_closed(self) -> None:
        outcome = self.race(lambda: TaskService().create_task(actor=self.actor, sprint=self.running, title='Late'))

        self.assertIsInstance(outcome.get('error'), TaskMutationError)
        self.assertFalse(Task.objects.filter(title='Late').exists())

    def test_should_move_a_ticket_by_flows_rules_once_the_switch_to_flow_landed(self) -> None:
        ticket = Task.objects.create(sprint=self.running, code='PAY-001', title='Pay', status=TaskStatus.IN_PROGRESS)

        outcome = self.race(
            lambda: TaskService().set_task_status(
                actor=self.actor, task=Task.objects.get(pk=ticket.pk), status=TaskStatus.IN_REVIEW
            )
        )

        ticket.refresh_from_db()
        self.assertIsInstance(outcome.get('error'), TaskMutationError)
        self.assertEqual((ticket.sprint_id, ticket.status), (self.board.pk, TaskStatus.BUILD))

    def test_should_start_a_ticket_on_the_board_in_to_do_once_the_switch_to_sprints_landed(self) -> None:
        self.project.delivery_mode = DeliveryMode.FLOW
        self.project.save(update_fields=['delivery_mode'])

        outcome = self.race(lambda: TaskService().create_task(actor=self.actor, sprint=self.board, title='Late'))

        self.assertNotIn('error', outcome)
        self.assertEqual(Task.objects.get(title='Late').status, TaskStatus.TODO)
