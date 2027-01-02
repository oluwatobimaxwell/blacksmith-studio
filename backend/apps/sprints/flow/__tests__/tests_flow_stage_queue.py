"""A full stage holds the tickets its room rule refuses in its queue, and lets them in, in order, once it has room."""

from __future__ import annotations

from django.utils import timezone
from rest_framework.exceptions import PermissionDenied

from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry
from apps.sprints.flow.services import FlowAutoPull
from apps.sprints.flow.services.flow_board import FlowBoard
from apps.sprints.flow.services.owner_share_full import OwnerShareFull
from apps.sprints.flow.services.stage_full import StageFull
from apps.sprints.flow.services.stage_queue import StageQueue
from apps.sprints.models import FlowSettings, StageQueueDrop, StageQueueEntry, StageQueueState, Task, TaskStatus
from apps.sprints.services.__tests__._factories import actor_for
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.tasks.task_service import TaskService


class FlowStageQueueTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        FlowSettings.objects.update_or_create(project=self.project, defaults={'plan_limit': 1, 'specs_limit': 1})
        self.planning = self.ticket(TaskStatus.PLAN)

    def ask(self, task: Task, status: str = TaskStatus.PLAN) -> None:
        """A person drags `task` into `status`."""
        TaskService().set_task_status(actor=self.actor, task=task, status=status, holds=True)

    def held(self, task: Task, status: str = TaskStatus.PLAN) -> StageFull:
        with self.assertRaises(StageFull) as refused:
            self.ask(task, status)
        return refused.exception

    def free(self, task: Task) -> None:
        """A ticket leaves the stage, and Flow's next pull lets the queue in."""
        Task.objects.filter(pk=task.pk).update(status=TaskStatus.CANCELLED)
        with self.captureOnCommitCallbacks(execute=True):
            FlowAutoPull().run(self.project)

    def entry(self, task: Task) -> StageQueueEntry:
        return StageQueueEntry.objects.filter(task=task).latest('created_at')

    def place(self, task: Task) -> int:
        return StageRegistry.of(TaskStatus.PLAN).queue(self.project).place_of(task)

    def test_should_hold_a_ticket_a_full_stage_refuses_and_say_where_it_waits(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG)

        refused = self.held(task)

        self.assertIn('It waits for room in Plan, 1st in line.', refused.said)
        self.assertEqual(self.entry(task).state, StageQueueState.WAITING)
        self.assertEqual(self.entry(task).asked_by, self.owner)
        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.BACKLOG)

    def test_should_let_the_ticket_in_once_the_stage_has_room(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG)
        self.held(task)

        self.free(self.planning)

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.PLAN)
        self.assertEqual(self.entry(task).state, StageQueueState.ADMITTED)

    def test_should_keep_a_ticket_waiting_while_the_stage_stays_full(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG)
        self.held(task)

        with self.captureOnCommitCallbacks(execute=True):
            FlowAutoPull().run(self.project)

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.BACKLOG)
        self.assertEqual(self.entry(task).state, StageQueueState.WAITING)

    def test_should_let_urgent_work_ahead_and_keep_blocked_tickets_at_the_bottom(self) -> None:
        blocked, older, urgent = (self.ticket(TaskStatus.BACKLOG) for _ in range(3))
        for task in (blocked, older, urgent):
            self.held(task)
        Task.objects.filter(pk=blocked.pk).update(blocked_at=timezone.now())
        Task.objects.filter(pk=urgent.pk).update(expedite=True)

        self.assertEqual([self.place(urgent), self.place(older), self.place(blocked)], [1, 2, 3])

        self.free(self.planning)
        urgent.refresh_from_db()
        self.assertEqual(urgent.status, TaskStatus.PLAN)

    def test_should_pass_a_blocked_ticket_over_and_give_it_its_place_back_once_unblocked(self) -> None:
        first, second = self.ticket(TaskStatus.BACKLOG), self.ticket(TaskStatus.BACKLOG)
        self.held(first)
        self.held(second)
        Task.objects.filter(pk=first.pk).update(blocked_at=timezone.now())
        self.assertEqual(self.place(first), 2)

        Task.objects.filter(pk=first.pk).update(blocked_at=None)

        self.assertEqual(self.place(first), 1)
        self.assertEqual(self.entry(first).state, StageQueueState.WAITING)

    def test_should_keep_a_tickets_place_when_the_move_is_asked_again(self) -> None:
        first, second = self.ticket(TaskStatus.BACKLOG), self.ticket(TaskStatus.BACKLOG)
        self.held(first)
        self.held(second)

        refused = self.held(first)

        self.assertIn('1st in line', refused.said)
        self.assertEqual(StageQueueEntry.objects.filter(task=first).count(), 1)

    def test_should_let_the_wait_go_when_the_ticket_moves_some_other_way(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG)
        self.held(task)

        self.ask(task, TaskStatus.CANCELLED)

        self.assertEqual(self.entry(task).state, StageQueueState.DROPPED)
        self.assertEqual(self.entry(task).dropped_because, StageQueueDrop.MOVED)

    def test_should_let_the_wait_go_and_say_why_when_another_rule_refuses_it_later(self) -> None:
        self.ticket(TaskStatus.SPECS)
        task = self.ticket(TaskStatus.PLAN)
        self.held(task, TaskStatus.SPECS)
        Task.objects.filter(pk=task.pk).update(intent_approved_at=None)

        self.free(Task.objects.get(status=TaskStatus.SPECS))

        entry = self.entry(task)
        self.assertEqual(entry.state, StageQueueState.DROPPED)
        self.assertEqual(entry.dropped_because, StageQueueDrop.REFUSED)
        self.assertTrue(entry.said)

    def test_should_hold_nothing_for_a_refusal_that_is_not_about_room(self) -> None:
        task = self.ticket(TaskStatus.PLAN, approved=False)

        with self.assertRaises(TaskMutationError) as refused:
            self.ask(task, TaskStatus.SPECS)

        self.assertNotIsInstance(refused.exception, StageFull)
        self.assertFalse(StageQueueEntry.objects.filter(task=task).exists())

    def test_should_hold_a_move_back_to_build_while_its_owner_has_their_share_in_deploy(self) -> None:
        self.people(1)
        self.fill(TaskStatus.DEPLOY, 2)
        task = self.ticket(TaskStatus.TEST)

        with self.assertRaises(OwnerShareFull) as refused:
            self.ask(task, TaskStatus.BUILD)

        self.assertIn('It waits for room in Build, 1st in line.', refused.exception.said)
        self.assertEqual(self.entry(task).stage, TaskStatus.BUILD)

        Task.objects.filter(pk=Task.objects.filter(status=TaskStatus.DEPLOY).first().pk).update(status=TaskStatus.DONE)
        with self.captureOnCommitCallbacks(execute=True):
            FlowAutoPull().run(self.project)

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.BUILD)

    def test_should_show_each_waiting_ticket_on_the_board_with_its_place(self) -> None:
        first, second = self.ticket(TaskStatus.BACKLOG), self.ticket(TaskStatus.BACKLOG)
        self.held(first)
        self.held(second)

        queued = FlowBoard().read(self.project).queued

        self.assertEqual(
            [(q.task_id, q.stage, q.place, q.blocked) for q in queued],
            [(str(first.pk), TaskStatus.PLAN, 1, False), (str(second.pk), TaskStatus.PLAN, 2, False)],
        )

    def test_should_let_whoever_asked_stop_the_wait(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG)
        self.held(task)

        StageQueue.cancel(task, actor=self.actor)

        self.assertEqual(self.entry(task).dropped_because, StageQueueDrop.CANCELLED)

    def test_should_refuse_to_stop_a_wait_somebody_else_asked_for_without_managing_sprints(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG)
        self.held(task)
        other = self.people(2)[1]

        with self.assertRaises(PermissionDenied):
            StageQueue.cancel(task, actor=actor_for(other))

        self.assertEqual(self.entry(task).state, StageQueueState.WAITING)
