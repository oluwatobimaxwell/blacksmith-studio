"""Service-layer tests for the draft / enrichment lifecycle."""

from __future__ import annotations

from django.test import TestCase

from apps.sprints.models.task import BOARD_STATUSES
from apps.sprints.models import (
    SprintEvent,
    SprintEventAction,
    SprintStatus,
    Task,
    TaskPriority,
    TaskStatus,
)
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.tasks.task_service import TaskDraftSpec, TaskService
from apps.notifications.enums import NotificationEvent
from apps.notifications.models import NotificationReceipt

from apps.sprints.services.__tests__._factories import (
    actor_for,
    seed_draft,
    seed_project,
    seed_sprint,
    seed_user,
)


class BulkCreateDraftsTests(TestCase):
    def test_creates_n_drafts_with_sequential_codes_and_sparse_order(
        self,
    ) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, code='APX')
        svc = TaskService()

        specs = [
            TaskDraftSpec(title='Land header', short_description='nav'),
            TaskDraftSpec(title='Hook up search'),
            TaskDraftSpec(title='Wire empty state'),
        ]
        created = svc.bulk_create_drafts(
            actor=actor_for(user), sprint=sprint, specs=specs,
        )

        self.assertEqual(len(created), 3)
        self.assertEqual([t.code for t in created], ['APX-001', 'APX-002', 'APX-003'])
        self.assertEqual([t.order for t in created], [1000, 2000, 3000])
        for task in created:
            self.assertEqual(task.status, TaskStatus.DRAFT)
            self.assertEqual(task.created_by_user_id, user.id)

    def test_advances_sprint_next_task_number_once(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, code='APX')
        TaskService().bulk_create_drafts(
            actor=actor_for(user), sprint=sprint,
            specs=[TaskDraftSpec(title=f'T{i}') for i in range(5)],
        )
        sprint.refresh_from_db()
        self.assertEqual(sprint.next_task_number, 6)

    def test_emits_single_tasks_drafted_event_with_payload(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, code='APX')
        TaskService().bulk_create_drafts(
            actor=actor_for(user, agent_slug='naledi'),
            sprint=sprint,
            specs=[
                TaskDraftSpec(title='A', domain='frontend'),
                TaskDraftSpec(
                    title='B', domain='backend',
                    secondary_domains=('qa',),
                ),
            ],
        )

        events = SprintEvent.objects.filter(
            sprint=sprint, action=SprintEventAction.TASKS_DRAFTED,
        )
        self.assertEqual(events.count(), 1)
        payload = events.first().payload
        self.assertEqual(payload['count'], 2)
        self.assertEqual(len(payload['tasks']), 2)
        self.assertEqual(payload['tasks'][0]['domain'], 'frontend')
        self.assertEqual(payload['tasks'][0]['secondary_domains'], [])
        self.assertEqual(payload['tasks'][1]['domain'], 'backend')
        self.assertEqual(payload['tasks'][1]['secondary_domains'], ['qa'])

    def test_rejects_when_assignee_user_and_agent_both_set(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, code='APX')
        with self.assertRaises(TaskMutationError):
            TaskService().bulk_create_drafts(
                actor=actor_for(user),
                sprint=sprint,
                specs=[TaskDraftSpec(
                    title='Bad', assignee_user_id=user.id,
                    assignee_agent_slug='naledi',
                )],
            )

    def test_rejects_archived_sprint(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(
            project, code='APX', status=SprintStatus.ARCHIVED,
        )
        with self.assertRaises(TaskMutationError):
            TaskService().bulk_create_drafts(
                actor=actor_for(user), sprint=sprint,
                specs=[TaskDraftSpec(title='x')],
            )

    def test_rejects_unknown_priority(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, code='APX')
        with self.assertRaises(TaskMutationError):
            TaskService().bulk_create_drafts(
                actor=actor_for(user), sprint=sprint,
                specs=[TaskDraftSpec(title='x', priority='urgent')],
            )

    def test_rejects_empty_specs(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, code='APX')
        with self.assertRaises(TaskMutationError):
            TaskService().bulk_create_drafts(
                actor=actor_for(user), sprint=sprint, specs=[],
            )


class DeleteDraftTaskTests(TestCase):
    def test_can_delete_a_draft_task(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, code='APX')
        draft = TaskService().bulk_create_drafts(
            actor=actor_for(user), sprint=sprint,
            specs=[TaskDraftSpec(title='throwaway')],
        )[0]
        TaskService().delete_task(actor=actor_for(user), task=draft)
        self.assertFalse(Task.objects.filter(pk=draft.pk).exists())


class DraftPromotionNotifiesAssigneeTests(TestCase):
    """`bulk_create_drafts` writes the assignee straight onto the row, so
    before this a task the planner handed to a teammate reached the board
    having never told them — manual assignment notified, agent sprint
    planning didn't.

    The trigger is the crossing onto the board, not one transition:
    enrichment is the usual route, but an apprentice can drag a draft
    onto the board first (the race the old enricher's idempotency
    guard exists for), and a set-aside draft can be restored.
    """

    def setUp(self) -> None:
        self.planner = seed_user(email='planner@example.com')
        self.teammate = seed_user(email='teammate@example.com')
        self.project = seed_project(self.planner)
        self.sprint = seed_sprint(
            self.project, code='APX', status=SprintStatus.ACTIVE,
        )

    def _draft_for(self, assignee) -> Task:
        return seed_draft(
            self.sprint,
            actor=actor_for(self.planner),
            assignee_user_id=assignee.id,
        )

    def _receipts_for(self, user) -> int:
        return NotificationReceipt.objects.filter(
            user=user, event_kind=NotificationEvent.TASK_ASSIGNED.value,
        ).count()

    def test_should_notify_when_a_draft_is_moved_onto_the_board_by_hand(
        self,
    ) -> None:
        """The apprentice beats the enrichment worker to it. Enrichment
        then early-returns, so this transition is the only chance to
        tell the assignee."""
        draft = self._draft_for(self.teammate)

        TaskService().set_task_status(
            actor=actor_for(self.planner), task=draft, status=TaskStatus.TODO,
        )

        self.assertEqual(self._receipts_for(self.teammate), 1)

    def test_should_notify_when_a_set_aside_draft_is_restored(self) -> None:
        draft = self._draft_for(self.teammate)

        TaskService().restore_task(actor=actor_for(self.planner), task=draft)

        self.assertEqual(self._receipts_for(self.teammate), 1)

    def test_should_stay_silent_while_the_task_is_still_a_draft(self) -> None:
        """A draft is a proposal enrichment may still rewrite — nobody
        should hear about it until it is real work."""
        self._draft_for(self.teammate)

        self.assertEqual(self._receipts_for(self.teammate), 0)
