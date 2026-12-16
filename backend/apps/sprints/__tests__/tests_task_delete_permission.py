"""Who may delete a task, and how the board is told.

Deleting is the destructive twin of cancelling: it takes the row, its
comments and its PR links with it, leaving only an audit event. So it
carries project-management authority, while cancelling stays open to
every member as the reversible option the board leads with.

The same rule rides on the serialized task as `capabilities.can_delete`
so the client can hide a button rather than offer one that 403s — these
tests hold those two answers together.
"""

from __future__ import annotations

from datetime import date

from rest_framework.test import APITestCase

from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser

from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus


def _user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name='U',
    )


class TaskDeletePermissionTests(APITestCase):
    def setUp(self) -> None:
        self.owner = _user('task-owner@example.com')
        self.project = Project.objects.create(
            user=self.owner, name='P', archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
        )
        self.sprint = Sprint.objects.create(
            project=self.project, number=1, code='TST', name='S',
            status=SprintStatus.ACTIVE,
            start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
        )
        self.task = Task.objects.create(
            sprint=self.sprint, title='Ship it', status=TaskStatus.TODO,
        )

    def _member(self) -> CustomUser:
        member = _user('task-member@example.com')
        ProjectMembership.objects.create(project=self.project, user=member)
        return member

    def _url(self) -> str:
        return f'/api/tasks/{self.task.id}/'

    def test_should_let_the_project_owner_delete(self) -> None:
        self.client.force_authenticate(self.owner)

        response = self.client.delete(self._url())

        self.assertEqual(response.status_code, 204)
        self.assertFalse(Task.objects.filter(pk=self.task.pk).exists())

    def test_should_refuse_a_plain_member(self) -> None:
        self.client.force_authenticate(self._member())

        response = self.client.delete(self._url())

        self.assertEqual(response.status_code, 403)
        self.assertTrue(Task.objects.filter(pk=self.task.pk).exists())

    def test_should_hide_the_task_from_a_stranger(self) -> None:
        self.client.force_authenticate(_user('task-stranger@example.com'))

        response = self.client.delete(self._url())

        self.assertEqual(response.status_code, 404)
        self.assertTrue(Task.objects.filter(pk=self.task.pk).exists())


class TaskCapabilitiesPayloadTests(APITestCase):
    """The advertised answer has to match the enforced one — a button
    that 403s is worse than no button."""

    def setUp(self) -> None:
        self.owner = _user('cap-owner@example.com')
        self.project = Project.objects.create(
            user=self.owner, name='P', archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
        )
        self.sprint = Sprint.objects.create(
            project=self.project, number=1, code='TST', name='S',
            status=SprintStatus.ACTIVE,
            start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
        )
        self.task = Task.objects.create(
            sprint=self.sprint, title='Ship it', status=TaskStatus.TODO,
        )

    def _can_delete_as(self, user: CustomUser) -> dict:
        self.client.force_authenticate(user)
        response = self.client.get(f'/api/tasks/{self.task.id}/')
        self.assertEqual(response.status_code, 200)
        return response.data['capabilities']['can_delete']

    def test_should_advertise_delete_to_the_owner(self) -> None:
        self.assertTrue(self._can_delete_as(self.owner)['state'])

    def test_should_withhold_delete_from_a_member(self) -> None:
        member = _user('cap-member@example.com')
        ProjectMembership.objects.create(project=self.project, user=member)

        result = self._can_delete_as(member)

        self.assertFalse(result['state'])
        self.assertTrue(
            result['reason'],
            'a denial has to say why — the reason drives the tooltip',
        )

    def test_should_carry_capabilities_on_the_board_listing(self) -> None:
        """The board renders from the list endpoint, so the flag has to
        arrive there too, not only on the detail route."""
        self.client.force_authenticate(self.owner)

        response = self.client.get(f'/api/tasks/?sprint={self.sprint.id}')

        self.assertEqual(response.status_code, 200)
        rows = response.data['results']
        self.assertTrue(rows)
        self.assertIn('can_delete', rows[0]['capabilities'])
