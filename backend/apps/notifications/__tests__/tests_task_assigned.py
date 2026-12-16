"""Tests for `TASK_ASSIGNED` — fires when a real user gets a task
handed to them.

Two surfaces:
  - The service trigger (`TaskService.assign_task` and
    `TaskService.create_task`) — skips the agent-assign, unassign,
    same-person reassign, and self-assign paths; fires otherwise.
  - The handler (`TaskAssignedNotification`) — prerenders a title,
    body, and deep-link to the task.
"""

from __future__ import annotations

from datetime import date, timedelta
from unittest import mock

from django.test import TestCase, override_settings

from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.sprints.models import (
    Sprint, SprintStatus, Task, TaskStatus,
)
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.tasks.task_service import TaskService
from apps.users.models import CustomUser

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.tasks.task_assigned import TaskAssignedNotification
from apps.notifications.models import NotificationReceipt


def _seed_project(owner_email: str = 'owner@example.com') -> tuple[CustomUser, Project]:
    owner = CustomUser.objects.create_user(
        email=owner_email, password='x', first_name='Owner',
    )
    project = Project.objects.create(
        user=owner, name='Atlas',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )
    return owner, project


def _seed_sprint(project: Project) -> Sprint:
    today = date.today()
    return Sprint.objects.create(
        project=project, number=1, code='ATL', name='Foundations',
        status=SprintStatus.ACTIVE,
        start_date=today, end_date=today + timedelta(days=14),
    )


def _seed_task(sprint: Sprint) -> Task:
    return Task.objects.create(
        sprint=sprint, title='Wire billing', code='ATL-7',
        status=TaskStatus.TODO,
    )


def _member(email: str = 'bola@example.com', first: str = 'Bola') -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name=first,
    )


def _kind() -> str:
    return NotificationEvent.TASK_ASSIGNED.value


@override_settings(FRONTEND_URL='https://app.test', INSTANCE_APPS='user')
class TaskAssignServiceTriggerTests(TestCase):
    def setUp(self) -> None:
        self.owner, self.project = _seed_project()
        self.sprint = _seed_sprint(self.project)
        self.task = _seed_task(self.sprint)
        self.member = _member()

    def test_should_notify_member_when_owner_assigns(self) -> None:
        TaskService().assign_task(
            actor=ActorContext(user=self.owner),
            task=self.task,
            user_id=self.member.pk,
        )
        receipts = NotificationReceipt.objects.filter(
            user=self.member, event_kind=_kind(),
        )
        self.assertEqual(receipts.count(), 1)
        receipt = receipts.first()
        self.assertIn('Owner', receipt.title)
        self.assertIn('Wire billing', receipt.title)
        self.assertIn(
            f'/{self.project.id}/sprints/{self.sprint.id}/'
            f'tasks/{self.task.id}',
            receipt.action_url,
        )

    def test_should_notify_member_when_created_with_assignee(self) -> None:
        task = TaskService().create_task(
            actor=ActorContext(user=self.owner),
            sprint=self.sprint,
            title='Wire refunds',
            assignee_user_id=self.member.pk,
        )
        receipts = NotificationReceipt.objects.filter(
            user=self.member, event_kind=_kind(),
        )
        self.assertEqual(receipts.count(), 1)
        self.assertIn('Wire refunds', receipts.first().title)
        self.assertEqual(receipts.first().subject_id, str(task.pk))

    def test_agent_assignment_does_not_notify(self) -> None:
        TaskService().assign_task(
            actor=ActorContext(user=self.owner),
            task=self.task,
            agent_slug='adaeze',
        )
        self.assertFalse(
            NotificationReceipt.objects.filter(event_kind=_kind()).exists(),
        )

    def test_unassign_does_not_notify(self) -> None:
        # Seed the task as already-assigned to the member so unassigning
        # is a real transition.
        self.task.assignee_user = self.member
        self.task.save(update_fields=['assignee_user'])
        TaskService().assign_task(
            actor=ActorContext(user=self.owner),
            task=self.task,
            user_id=None,
        )
        self.assertFalse(
            NotificationReceipt.objects.filter(event_kind=_kind()).exists(),
        )

    def test_self_assign_does_not_notify(self) -> None:
        # Owner picks their own task off the board — no point pinging
        # themselves.
        TaskService().assign_task(
            actor=ActorContext(user=self.owner),
            task=self.task,
            user_id=self.owner.pk,
        )
        self.assertFalse(
            NotificationReceipt.objects.filter(event_kind=_kind()).exists(),
        )

    def test_no_op_reassign_to_same_person_does_not_notify(self) -> None:
        # First assign — fires one notification.
        TaskService().assign_task(
            actor=ActorContext(user=self.owner),
            task=self.task,
            user_id=self.member.pk,
        )
        NotificationReceipt.objects.all().delete()
        # Re-write the same assignee (typical PATCH echo from the FE).
        TaskService().assign_task(
            actor=ActorContext(user=self.owner),
            task=self.task,
            user_id=self.member.pk,
        )
        self.assertFalse(
            NotificationReceipt.objects.filter(event_kind=_kind()).exists(),
        )

    def test_agent_actor_surfaces_persona_name(self) -> None:
        # Assignment came via an agent tool call (an EM handing off).
        TaskService().assign_task(
            actor=ActorContext(user=self.owner, agent_slug='adaeze'),
            task=self.task,
            user_id=self.member.pk,
        )
        receipt = NotificationReceipt.objects.get(
            user=self.member, event_kind=_kind(),
        )
        self.assertIn('Adaeze', receipt.title)

    def test_dispatcher_failure_does_not_break_assignment(self) -> None:
        # A notifications outage cannot kill the originating assign —
        # the row must land + the audit event must record even when
        # dispatch raises.
        with mock.patch(
            'apps.notifications.services.NotificationDispatcher.dispatch',
            side_effect=RuntimeError('boom'),
        ):
            TaskService().assign_task(
                actor=ActorContext(user=self.owner),
                task=self.task,
                user_id=self.member.pk,
            )
        self.task.refresh_from_db()
        self.assertEqual(self.task.assignee_user_id, self.member.pk)


@override_settings(FRONTEND_URL='https://app.test', INSTANCE_APPS='user')
class TaskAssignedHandlerTests(TestCase):
    def setUp(self) -> None:
        self.owner, self.project = _seed_project()
        self.sprint = _seed_sprint(self.project)
        self.task = _seed_task(self.sprint)
        self.member = _member()

    def test_prerender_builds_title_body_and_url(self) -> None:
        result = TaskAssignedNotification.prerender(
            user=self.member,
            context={
                'task_id': str(self.task.pk),
                'sprint_id': str(self.sprint.pk),
                'project_id': str(self.project.pk),
                'assigned_by': 'Owner',
            },
        )
        self.assertEqual(
            result['title'], 'Owner assigned you Wire billing',
        )
        self.assertIn('Open the task', result['body'])
        # Workspace-prefixed URL — the project's personal-org
        # `organization_id` is now populated on every project.
        self.assertEqual(
            result['action_url'],
            f'https://app.test/{self.project.organization_id}/'
            f'projects/{self.project.pk}/'
            f'sprints/{self.sprint.pk}/tasks/{self.task.pk}',
        )

    def test_prerender_falls_back_when_task_vanished(self) -> None:
        # Resilient soft-path: the dispatcher pre-renders synchronously,
        # so a deleted task between trigger and dispatch must not throw.
        result = TaskAssignedNotification.prerender(
            user=self.member,
            context={
                'task_id': '00000000-0000-0000-0000-000000000000',
                'sprint_id': str(self.sprint.pk),
                'project_id': str(self.project.pk),
                'assigned_by': 'Owner',
            },
        )
        self.assertIn('Owner', result['title'])
        self.assertIn('a task', result['title'].lower())

    def test_prerender_falls_back_when_actor_label_missing(self) -> None:
        # Older callers may not have stamped `assigned_by` — the copy
        # still needs to read.
        result = TaskAssignedNotification.prerender(
            user=self.member,
            context={
                'task_id': str(self.task.pk),
                'sprint_id': str(self.sprint.pk),
                'project_id': str(self.project.pk),
            },
        )
        self.assertTrue(
            result['title'].startswith('Your team assigned you'),
        )
