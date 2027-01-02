"""A full stage holds the tickets its room rule refuses in its queue, and lets them in, in order, once it has room."""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

from django.utils import timezone
from rest_framework.exceptions import PermissionDenied

from apps.notifications.enums import NotificationEvent
from apps.organizations.enums import ManagerRole, ManagerStatus, OrganizationKind
from apps.organizations.models import Organization, OrganizationManager
from apps.projects.models import Project
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry
from apps.sprints.flow.services import FlowAutoPull
from apps.sprints.flow.services.flow_board import FlowBoard
from apps.sprints.flow.services.owner_share_full import OwnerShareFull
from apps.sprints.flow.services.stage_full import StageFull
from apps.sprints.flow.services.stage_queue import StageQueue
from apps.sprints.flow.services.stage_queue_backfill import StageQueueBackfill
from apps.sprints.models import (
    FlowDraftPart,
    FlowSettings,
    StageQueueDrop,
    StageQueueEntry,
    StageQueueState,
    Task,
    TaskStatus,
    TaskStatusChange,
)
from apps.sprints.services.__tests__._factories import actor_for, seed_user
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

    def test_should_end_a_forced_wait_whose_checks_no_longer_pass_and_tell_whoever_asked(self) -> None:
        # The work moved on by itself once its checks passed, so the move was forced past them. While it waited for
        # room the checks stopped passing (a new commit, failing CI): it may not come in on the old result.
        task = self.ticket(TaskStatus.REVIEW)
        StageQueueEntry.objects.create(
            task=task, stage=TaskStatus.TEST, from_status=TaskStatus.REVIEW, asked_by=self.owner, forced=True,
        )

        with patch('apps.notifications.services.NotificationService.notify') as notify:
            with self.captureOnCommitCallbacks(execute=True):
                StageQueue(self.project, TaskStatus.TEST).admit()

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.REVIEW)
        ended = self.entry(task)
        self.assertEqual(ended.dropped_because, StageQueueDrop.REFUSED)
        self.assertTrue(ended.said)
        notify.assert_called_once()
        self.assertEqual(notify.call_args.kwargs['user'], self.owner)
        self.assertEqual(notify.call_args.kwargs['event'], NotificationEvent.FLOW_WAIT_ENDED)
        self.assertEqual(notify.call_args.kwargs['context']['reason'], ended.said)

    def test_should_not_let_in_a_wait_stopped_after_the_queue_was_read(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG)
        self.held(task)
        queue = StageQueue(self.project, TaskStatus.PLAN)
        read = list(queue.waiting())
        StageQueue.cancel(task, actor=self.actor)
        Task.objects.filter(pk=self.planning.pk).update(status=TaskStatus.CANCELLED)

        self.assertFalse(queue._admit(read[0]))

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.BACKLOG)

    def test_should_not_let_in_a_ticket_moved_after_the_queue_was_read(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG)
        self.held(task)
        queue = StageQueue(self.project, TaskStatus.PLAN)
        read = list(queue.waiting())
        Task.objects.filter(pk=task.pk).update(status=TaskStatus.CANCELLED)
        Task.objects.filter(pk=self.planning.pk).update(status=TaskStatus.CANCELLED)

        self.assertFalse(queue._admit(read[0]))

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.CANCELLED)
        self.assertEqual(self.entry(task).dropped_because, StageQueueDrop.MOVED)

    def test_should_hold_nothing_when_the_ticket_moved_before_the_hold(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG)

        place = StageQueue(self.project, TaskStatus.PLAN).hold(
            task, actor=self.actor, forced=False, source=TaskStatus.SPECS,
        )

        self.assertEqual(place, 0)
        self.assertFalse(StageQueueEntry.objects.filter(task=task).exists())

    def test_should_keep_one_wait_when_the_move_is_held_twice(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG)
        queue = StageQueue(self.project, TaskStatus.PLAN)

        queue.hold(task, actor=self.actor, forced=False, source=TaskStatus.BACKLOG)
        queue.hold(task, actor=self.actor, forced=False, source=TaskStatus.BACKLOG)

        self.assertEqual(StageQueueEntry.objects.filter(task=task, state=StageQueueState.WAITING).count(), 1)

    def test_should_end_the_wait_when_whoever_asked_left_the_project(self) -> None:
        other = self.people(2)[1]
        task = self.ticket(TaskStatus.BACKLOG)
        with self.assertRaises(StageFull):
            TaskService().set_task_status(actor=actor_for(other), task=task, status=TaskStatus.PLAN, holds=True)
        self.project.memberships.filter(user=other).update(removed_at=timezone.now())

        self.free(self.planning)

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.BACKLOG)
        ended = self.entry(task)
        self.assertEqual(ended.dropped_because, StageQueueDrop.REFUSED)
        self.assertIn('no longer on the project', ended.said)

    def test_should_let_in_a_move_a_workspace_admin_asked_for_without_being_on_the_project(self) -> None:
        admin = seed_user('admin@example.com')
        org = Organization.objects.create(
            name='Forge Team', slug='forge-team', kind=OrganizationKind.TEAM, created_by=self.owner,
            billing_email='billing@forge.dev',
        )
        OrganizationManager.objects.create(
            organization=org, user=admin, role=ManagerRole.ADMIN, status=ManagerStatus.ACTIVE,
        )
        Project.objects.filter(pk=self.project.pk).update(organization=org)
        task = self.ticket(TaskStatus.BACKLOG)
        with self.assertRaises(StageFull):
            TaskService().set_task_status(actor=actor_for(admin), task=task, status=TaskStatus.PLAN, holds=True)

        self.free(self.planning)

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.PLAN)

    def test_should_end_an_approvals_wait_once_moving_on_when_approved_is_switched_off(self) -> None:
        task = self.ticket(TaskStatus.SPECS, description='Build it.')
        StageQueueEntry.objects.create(
            task=task, stage=TaskStatus.BUILD, from_status=TaskStatus.SPECS, asked_by=self.owner,
            approved_part=FlowDraftPart.SPEC,
        )
        FlowSettings.objects.filter(project=self.project).update(advance_on_approval=False)

        StageQueue(self.project, TaskStatus.BUILD).admit()

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.SPECS)
        ended = self.entry(task)
        self.assertEqual(ended.dropped_because, StageQueueDrop.REFUSED)
        self.assertIn('switched off', ended.said)

    def test_should_mark_a_wait_an_approval_asked_for_and_unmark_it_when_a_person_asks_the_move(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG)
        queue = StageQueue(self.project, TaskStatus.PLAN)
        queue.hold(task, actor=self.actor, forced=False, source=TaskStatus.BACKLOG, approved_part=FlowDraftPart.INTENT)
        self.assertEqual(self.entry(task).approved_part, FlowDraftPart.INTENT)

        self.held(task)

        self.assertEqual(self.entry(task).approved_part, '')

    def test_should_make_an_approvals_wait_a_persons_own_when_they_ask_the_same_move(self) -> None:
        approver, person = self.people(3)[1:]
        task = self.ticket(TaskStatus.BACKLOG)
        queue = StageQueue(self.project, TaskStatus.PLAN)
        queue.hold(
            task, actor=actor_for(approver), forced=False, source=TaskStatus.BACKLOG, approved_part=FlowDraftPart.INTENT,
        )
        queue.hold(task, actor=actor_for(person), forced=False, source=TaskStatus.BACKLOG)
        self.project.memberships.filter(user=approver).update(removed_at=timezone.now())

        self.free(self.planning)

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.PLAN)
        self.assertEqual(self.entry(task).asked_by, person)

    def test_should_let_the_person_who_took_over_an_approvals_wait_stop_it(self) -> None:
        approver, person = self.people(3)[1:]
        task = self.ticket(TaskStatus.BACKLOG)
        queue = StageQueue(self.project, TaskStatus.PLAN)
        queue.hold(
            task, actor=actor_for(approver), forced=False, source=TaskStatus.BACKLOG, approved_part=FlowDraftPart.INTENT,
        )
        queue.hold(task, actor=actor_for(person), forced=False, source=TaskStatus.BACKLOG)

        StageQueue.cancel(task, actor=actor_for(person))

        self.assertEqual(self.entry(task).dropped_because, StageQueueDrop.CANCELLED)

    def test_should_keep_a_persons_wait_theirs_when_an_approval_asks_the_same_move_after(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG)
        self.held(task)

        StageQueue(self.project, TaskStatus.PLAN).hold(
            task, actor=self.actor, forced=False, source=TaskStatus.BACKLOG, approved_part=FlowDraftPart.INTENT,
        )

        self.assertEqual(self.entry(task).approved_part, '')

    def test_should_not_mark_another_wait_when_an_approvals_move_holds_nothing(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG)
        self.held(task)

        place = StageQueue(self.project, TaskStatus.SPECS).hold(
            task, actor=self.actor, forced=False, source=TaskStatus.PLAN, approved_part=FlowDraftPart.INTENT,
        )

        self.assertEqual(place, 0)
        self.assertEqual((self.entry(task).stage, self.entry(task).approved_part), (TaskStatus.PLAN, ''))

    def test_should_leave_a_ticket_blocked_after_the_queue_was_read_waiting_in_its_place(self) -> None:
        task = self.ticket(TaskStatus.BACKLOG)
        self.held(task)
        queue = StageQueue(self.project, TaskStatus.PLAN)
        read = list(queue.waiting())
        Task.objects.filter(pk=task.pk).update(blocked_at=timezone.now())
        Task.objects.filter(pk=self.planning.pk).update(status=TaskStatus.CANCELLED)

        self.assertIsNone(queue._admit(read[0]))

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.BACKLOG)
        self.assertEqual(self.entry(task).state, StageQueueState.WAITING)

    def test_should_backfill_once_the_waits_the_old_retries_owed(self) -> None:
        approved = timezone.now()
        task = self.ticket(TaskStatus.SPECS, description='Build it.')
        Task.objects.filter(pk=task.pk).update(spec_approved_at=approved, spec_approved_by=self.owner)
        TaskStatusChange.objects.create(
            task=task,
            from_status=TaskStatus.PLAN,
            to_status=TaskStatus.SPECS,
            changed_at=approved - timedelta(minutes=5),
        )
        not_owed = self.ticket(TaskStatus.SPECS, approved=False, description='Not yet.')

        self.assertEqual(StageQueueBackfill().run(), 1)
        self.assertEqual(StageQueueBackfill().run(), 0)

        waiting = self.entry(task)
        self.assertEqual(
            (waiting.stage, waiting.from_status, waiting.approved_part, waiting.asked_by),
            (TaskStatus.BUILD, TaskStatus.SPECS, FlowDraftPart.SPEC, self.owner),
        )
        self.assertFalse(StageQueueEntry.objects.filter(task=not_owed).exists())

    def test_should_publish_the_board_once_for_a_project_however_many_tickets_are_backfilled(self) -> None:
        approved = timezone.now()
        for _ in range(3):
            task = self.ticket(TaskStatus.SPECS, description='Build it.')
            Task.objects.filter(pk=task.pk).update(spec_approved_at=approved, spec_approved_by=self.owner)
            TaskStatusChange.objects.create(
                task=task,
                from_status=TaskStatus.PLAN,
                to_status=TaskStatus.SPECS,
                changed_at=approved - timedelta(minutes=5),
            )

        with patch('apps.sprints.flow.services.flow_board_live.FlowBoardLive.publish') as publish:
            with self.captureOnCommitCallbacks(execute=True):
                self.assertEqual(StageQueueBackfill().run(), 3)

        publish.assert_called_once_with(self.project)

    def test_should_refuse_at_once_and_hold_nothing_when_a_full_stage_would_refuse_the_move_anyway(self) -> None:
        # Deploy is full, but the ticket's checks have not passed either: that refusal comes first, so nothing waits.
        FlowSettings.objects.filter(project=self.project).update(deploy_limit=1)
        self.ticket(TaskStatus.DEPLOY)
        task = self.ticket(TaskStatus.TEST)

        with self.assertRaises(TaskMutationError) as refused:
            self.ask(task, TaskStatus.DEPLOY)

        self.assertNotIsInstance(refused.exception, StageFull)
        self.assertNotIn('waits for room', refused.exception.said)
        self.assertFalse(StageQueueEntry.objects.filter(task=task).exists())
