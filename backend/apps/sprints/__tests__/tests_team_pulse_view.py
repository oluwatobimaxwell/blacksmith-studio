"""End-to-end tests for `GET /api/sprints/<id>/team-pulse/`."""

from __future__ import annotations

from datetime import date

from rest_framework.test import APIClient, APITestCase

from apps.ai.agent_slugs import AgentSlug
from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.users.models import CustomUser

from apps.sprints.models import (
    Sprint,
    SprintMember,
    SprintStatus,
    Task,
    TaskStatus,
)


def _seed_user(email: str = 'apprentice@example.com') -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name='Apprentice',
    )


def _seed_project(user: CustomUser, name: str = 'Lendkit') -> Project:
    return Project.objects.create(
        user=user, name=name, archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )


def _seed_sprint(project: Project) -> Sprint:
    return Sprint.objects.create(
        project=project, number=1, code='S01', name='Sprint',
        status=SprintStatus.ACTIVE,
        start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
    )


class TeamPulseViewTests(APITestCase):
    def setUp(self) -> None:
        self.user = _seed_user()
        self.project = _seed_project(self.user)
        self.sprint = _seed_sprint(self.project)
        self.client: APIClient
        self.client.force_authenticate(user=self.user)

    def _url(self, sprint=None) -> str:
        target = sprint or self.sprint
        return f'/api/sprints/{target.id}/team-pulse/'

    def test_should_require_authentication(self) -> None:
        self.client.force_authenticate(user=None)
        r = self.client.get(self._url())
        self.assertEqual(r.status_code, 401)

    def test_should_404_for_someone_elses_sprint(self) -> None:
        other = _seed_user(email='other@example.com')
        other_project = _seed_project(other, name='Theirs')
        their_sprint = _seed_sprint(other_project)
        r = self.client.get(self._url(their_sprint))
        self.assertEqual(r.status_code, 404)

    def test_should_return_empty_list_when_no_members(self) -> None:
        r = self.client.get(self._url())
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data, [])

    def test_should_return_idle_row_when_member_has_no_in_progress_task(self) -> None:
        SprintMember.objects.create(sprint=self.sprint, user=self.user)

        r = self.client.get(self._url())
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.data), 1)
        row = r.data[0]
        self.assertEqual(row['actor']['kind'], 'user')
        self.assertIsNone(row['current_task'])
        self.assertIsNone(row['last_active_at'])

    def test_should_surface_user_members_current_in_progress_task(self) -> None:
        SprintMember.objects.create(sprint=self.sprint, user=self.user)
        # Two tasks on the sprint — one in progress (should surface),
        # one done (should not).
        in_flight = Task.objects.create(
            sprint=self.sprint, title='Active card',
            status=TaskStatus.IN_PROGRESS, assignee_user=self.user,
        )
        Task.objects.create(
            sprint=self.sprint, title='Finished',
            status=TaskStatus.DONE, assignee_user=self.user,
        )

        r = self.client.get(self._url())
        row = r.data[0]
        self.assertIsNotNone(row['current_task'])
        self.assertEqual(row['current_task']['id'], str(in_flight.id))
        self.assertEqual(row['current_task']['status'], 'in_progress')
        # last_active_at = MAX(updated_at) across all assigned tasks.
        self.assertIsNotNone(row['last_active_at'])

    def test_should_surface_agent_members_current_in_progress_task(self) -> None:
        SprintMember.objects.create(
            sprint=self.sprint, agent_slug=AgentSlug.TUNDE,
        )
        agent_task = Task.objects.create(
            sprint=self.sprint, title='Backend chunk',
            status=TaskStatus.IN_PROGRESS,
            assignee_agent_slug=AgentSlug.TUNDE,
        )

        r = self.client.get(self._url())
        row = r.data[0]
        self.assertEqual(row['actor']['kind'], 'agent')
        self.assertEqual(row['current_task']['id'], str(agent_task.id))

    def test_should_order_humans_first_then_agents_alphabetical(self) -> None:
        SprintMember.objects.create(
            sprint=self.sprint, agent_slug=AgentSlug.TUNDE,
        )
        SprintMember.objects.create(
            sprint=self.sprint, agent_slug=AgentSlug.ADAEZE,
        )
        SprintMember.objects.create(sprint=self.sprint, user=self.user)

        r = self.client.get(self._url())
        kinds = [row['actor']['kind'] for row in r.data]
        self.assertEqual(kinds, ['user', 'agent', 'agent'])
        # Agents alphabetical: adaeze before tunde.
        agent_slugs = [
            row['actor']['id'] for row in r.data
            if row['actor']['kind'] == 'agent'
        ]
        self.assertEqual(agent_slugs, [AgentSlug.ADAEZE, AgentSlug.TUNDE])

    def test_should_not_leak_other_users_tasks_to_a_member(self) -> None:
        SprintMember.objects.create(sprint=self.sprint, user=self.user)
        other = _seed_user(email='other@example.com')
        # Another user's task on the same sprint — shouldn't surface
        # for our member.
        Task.objects.create(
            sprint=self.sprint, title='Their card',
            status=TaskStatus.IN_PROGRESS, assignee_user=other,
        )
        r = self.client.get(self._url())
        self.assertIsNone(r.data[0]['current_task'])
