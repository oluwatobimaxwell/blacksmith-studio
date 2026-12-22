"""`FlowCase` — a Flow project on an instance with Flow on: its board, its people and tickets on it."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase, override_settings
from django.utils import timezone

from apps.projects.models import DeliveryMode, ProjectMembership, ProjectMode
from apps.sprints.models import Task, TaskStatus
from apps.sprints.services.__tests__._factories import actor_for, seed_project, seed_user
from apps.sprints.services.flow.sandbox_capacity import SandboxCapacity
from apps.sprints.services.tasks.project_backlog import ProjectBacklog


@override_settings(FLOW_ENABLED=True)
class FlowCase(TestCase):
    #: The server's sandboxes, as the launcher would say: plenty, unless a test says otherwise.
    SANDBOXES: int | None = None

    def setUp(self) -> None:
        self.owner = seed_user()
        self.project = seed_project(self.owner)
        self.project.mode = ProjectMode.PROFESSIONAL
        self.project.delivery_mode = DeliveryMode.FLOW
        self.project.repo_full_name = 'acme/atlas'
        self.project.save(update_fields=['mode', 'delivery_mode', 'repo_full_name'])
        self.board = ProjectBacklog().for_project(self.project)
        self.actor = actor_for(self.owner)
        patcher = mock.patch.object(SandboxCapacity, 'limit', return_value=self.SANDBOXES)
        patcher.start()
        self.addCleanup(patcher.stop)
        self._numbers = 0

    def people(self, count: int) -> list:
        """`count` people working on the project, the owner among them."""
        users = [self.owner, *(seed_user(f'dev{n}@example.com') for n in range(1, count))]
        for user in users:
            ProjectMembership.objects.get_or_create(project=self.project, user=user)
        return users

    def ticket(self, status: str = TaskStatus.DESIGN, *, owner=None, approved: bool = True, **fields) -> Task:
        """A ticket on the board, its intent and spec approved unless `approved` is off."""
        self._numbers += 1
        now = timezone.now() if approved else None
        return Task.objects.create(
            sprint=self.board,
            code=f'BACKLOG-{self._numbers:03d}',
            title=f'Ticket {self._numbers}',
            status=status,
            assignee_user=owner if owner is not None else self.owner,
            intent_approved_at=now,
            spec_approved_at=now,
            **fields,
        )

    def fill(self, status: str, count: int, **fields) -> list[Task]:
        return [self.ticket(status, **fields) for _ in range(count)]
