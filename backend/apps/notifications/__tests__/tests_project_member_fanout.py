"""Behaviour for shared-project notification fan-out.

`notify_project_members` reaches every active member (owner included),
skips removed members and the excluded actor, and dedupes per user.
Plus an end-to-end check that a sprint-completed event now fans to a
member, not just the owner.
"""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from apps.notifications.enums import NotificationEvent
from apps.notifications.models import NotificationReceipt
from apps.notifications.services import NotificationService
from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    Specialization,
)
from apps.sprints.models import Sprint, SprintStatus
from apps.users.models import CustomUser


def _user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name='U',
    )


def _project(owner: CustomUser) -> Project:
    return Project.objects.create(
        user=owner, name='Atlas',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )


def _receipts(user, event) -> int:
    return NotificationReceipt.objects.filter(
        user=user, event_kind=event.value,
    ).count()


class NotifyProjectMembersTests(TestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@example.com')
        self.member = _user('member@example.com')
        self.project = _project(self.owner)
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
        )

    def test_should_notify_owner_and_every_active_member(self) -> None:
        NotificationService().notify_project_members(
            project=self.project,
            event=NotificationEvent.PROJECT_PLAN_READY,
            context={'project_id': self.project.id},
        )
        self.assertEqual(
            _receipts(self.owner, NotificationEvent.PROJECT_PLAN_READY), 1,
        )
        self.assertEqual(
            _receipts(self.member, NotificationEvent.PROJECT_PLAN_READY), 1,
        )

    def test_should_skip_removed_members(self) -> None:
        membership = self.project.memberships.get(user=self.member)
        membership.removed_at = timezone.now()
        membership.save(update_fields=['removed_at'])
        NotificationService().notify_project_members(
            project=self.project,
            event=NotificationEvent.PROJECT_PLAN_READY,
            context={'project_id': self.project.id},
        )
        self.assertEqual(
            _receipts(self.member, NotificationEvent.PROJECT_PLAN_READY), 0,
        )

    def test_should_skip_the_excluded_actor(self) -> None:
        NotificationService().notify_project_members(
            project=self.project,
            event=NotificationEvent.PROJECT_PLAN_READY,
            context={'project_id': self.project.id},
            exclude_user=self.owner,
        )
        self.assertEqual(
            _receipts(self.owner, NotificationEvent.PROJECT_PLAN_READY), 0,
        )
        self.assertEqual(
            _receipts(self.member, NotificationEvent.PROJECT_PLAN_READY), 1,
        )

    def test_should_dedupe_repeat_dispatch_per_user(self) -> None:
        for _ in range(2):
            NotificationService().notify_project_members(
                project=self.project,
                event=NotificationEvent.PROJECT_PLAN_READY,
                context={'project_id': self.project.id},
            )
        self.assertEqual(
            _receipts(self.member, NotificationEvent.PROJECT_PLAN_READY), 1,
        )


class SprintCompletedFanOutTests(TestCase):
    def test_should_fan_sprint_completed_to_a_member(self) -> None:
        from apps.sprints.services.sprint.sprint_service import SprintService

        owner = _user('owner@example.com')
        member = _user('member@example.com')
        project = _project(owner)
        ProjectMembership.objects.create(project=project, user=member)
        today = timezone.now().date()
        sprint = Sprint.objects.create(
            project=project, name='Sprint 1', number=1, code='ATL',
            start_date=today, end_date=today + timedelta(days=14),
            status=SprintStatus.ACTIVE,
        )

        SprintService._notify_sprint_completed(sprint)

        self.assertEqual(
            _receipts(member, NotificationEvent.SPRINT_COMPLETED), 1,
        )
        self.assertEqual(
            _receipts(owner, NotificationEvent.SPRINT_COMPLETED), 1,
        )


class FanOutIsolationTests(TestCase):
    def test_should_not_let_one_failing_recipient_block_the_rest(self) -> None:
        from unittest.mock import patch

        owner = _user('owner@example.com')
        member = _user('member@example.com')
        project = _project(owner)
        ProjectMembership.objects.create(project=project, user=member)

        original = NotificationService.notify

        def flaky(self, *, user, event, context=None, subject_id=''):
            if user.pk == owner.pk:
                raise RuntimeError('template exploded')
            return original(self, user=user, event=event, context=context, subject_id=subject_id)

        with patch.object(NotificationService, 'notify', flaky):
            NotificationService().notify_project_members(
                project=project,
                event=NotificationEvent.PROJECT_PLAN_READY,
                context={'project_id': project.id},
            )

        self.assertEqual(
            _receipts(member, NotificationEvent.PROJECT_PLAN_READY), 1,
        )

    def test_should_propagate_database_errors_out_of_the_fanout(self) -> None:
        from unittest.mock import patch

        from django.db import DatabaseError

        owner = _user('owner@example.com')
        member = _user('member@example.com')
        project = _project(owner)
        ProjectMembership.objects.create(project=project, user=member)

        def boom(self, *, user, event, context=None, subject_id=''):
            raise DatabaseError('connection aborted')

        with patch.object(NotificationService, 'notify', boom):
            with self.assertRaises(DatabaseError):
                NotificationService().notify_project_members(
                    project=project,
                    event=NotificationEvent.PROJECT_PLAN_READY,
                    context={'project_id': project.id},
                )
