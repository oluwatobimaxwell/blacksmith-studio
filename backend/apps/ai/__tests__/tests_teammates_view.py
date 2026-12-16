"""Behaviour for the unified project teammates endpoint.

`GET /api/ai/teammates/?project_id=` returns AI agents and human members
in one flat list, each row the same shape with a `kind` discriminator.
"""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.ai.agent_registry import agent_registry
from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser


def _user(email: str, first: str = 'U') -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name=first,
    )


def _project(user: CustomUser) -> Project:
    return Project.objects.create(
        user=user, name='Atlas',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )


class TeammatesEndpointTests(StandInTeam, APITestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@example.com', 'Ada')
        self.project = _project(self.owner)
        self.member = _user('member@example.com', 'Bo')
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
            specialization=Specialization.BACKEND,
        )
        self.client.force_authenticate(user=self.owner)

    def _get(self, project_id=None):
        pid = self.project.id if project_id is None else project_id
        return self.client.get(f'/api/ai/teammates/?project_id={pid}')

    def test_should_return_agents_and_humans_in_one_list(self) -> None:
        res = self._get()
        self.assertEqual(res.status_code, 200)
        kinds = {row['kind'] for row in res.data}
        self.assertEqual(kinds, {'agent', 'human'})
        humans = [r for r in res.data if r['kind'] == 'human']
        agents = [r for r in res.data if r['kind'] == 'agent']
        self.assertEqual(len(humans), 2)
        self.assertEqual(len(agents), len(agent_registry.teammates))

    def test_should_give_every_row_the_same_shape(self) -> None:
        res = self._get()
        shapes = {frozenset(row.keys()) for row in res.data}
        self.assertEqual(len(shapes), 1, 'all rows must share one schema')

    def test_should_list_humans_before_agents_with_caller_first(self) -> None:
        res = self._get()
        self.assertEqual(res.data[0]['kind'], 'human')
        self.assertTrue(res.data[0]['is_you'])
        self.assertEqual(res.data[0]['id'], f'human:{self.owner.id}')
        # The first agent appears only after the humans.
        first_agent_idx = next(
            i for i, r in enumerate(res.data) if r['kind'] == 'agent'
        )
        self.assertTrue(
            all(r['kind'] == 'human' for r in res.data[:first_agent_idx]),
        )

    def test_should_mark_the_owner_row(self) -> None:
        res = self._get()
        owner_row = next(r for r in res.data if r['id'] == f'human:{self.owner.id}')
        self.assertTrue(owner_row['is_owner'])
        self.assertEqual(owner_row['role'], 'Project owner')
        self.assertEqual(owner_row['team']['id'], 'people')
        self.assertIsNone(owner_row['slug'])
        self.assertEqual(owner_row['user_id'], self.owner.id)

    def test_should_surface_member_focus_as_role(self) -> None:
        res = self._get()
        member_row = next(r for r in res.data if r['id'] == f'human:{self.member.id}')
        self.assertFalse(member_row['is_owner'])
        self.assertFalse(member_row['is_you'])
        self.assertEqual(
            member_row['role'], Specialization(Specialization.BACKEND).label,
        )

    def test_should_carry_agent_identity_and_dm_fields(self) -> None:
        res = self._get()
        agent = next(r for r in res.data if r['kind'] == 'agent')
        self.assertTrue(agent['id'].startswith('agent:'))
        self.assertIsNotNone(agent['slug'])
        self.assertIn('has_unread', agent)
        self.assertIsNotNone(agent['team'])
        self.assertIsNone(agent['user_id'])

    def test_should_include_the_renamed_em_agent(self) -> None:
        res = self._get()
        em = next(r for r in res.data if r['slug'] == 'adaeze')
        self.assertEqual(em['name'], 'Adaeze')
        self.assertEqual(em['kind'], 'agent')

    def test_should_400_without_a_project_id(self) -> None:
        res = self.client.get('/api/ai/teammates/')
        self.assertEqual(res.status_code, 400)

    def test_should_404_for_a_project_the_caller_cannot_see(self) -> None:
        stranger = _user('stranger@example.com')
        other = _project(stranger)
        res = self._get(project_id=other.id)
        self.assertEqual(res.status_code, 404)

    def test_should_404_for_a_malformed_project_id(self) -> None:
        res = self._get(project_id='not-a-uuid')
        self.assertEqual(res.status_code, 404)
