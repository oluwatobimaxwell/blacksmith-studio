"""The agents a product has, and who does a role's work."""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.ai.agent_registry import AgentRegistry, UnknownAgentError
from apps.ai.agent_roles import AgentRole
from apps.ai.agent_slugs import AgentSlug
from studio.agent import StudioAgent


class _Lead(StudioAgent):
    slug = AgentSlug.ADAEZE
    role_key = AgentRole.EM
    is_project_teammate = True


class _Recruiter(StudioAgent):
    slug = AgentSlug.CLAIRE
    role_key = AgentRole.TECHNICAL_RECRUITER


class AgentRegistryTests(SimpleTestCase):
    def setUp(self) -> None:
        self.registry = AgentRegistry()

    def test_should_give_every_role_to_studios_agent_without_named_agents(self) -> None:
        for role in AgentRole:
            with self.subTest(role=role):
                self.assertIs(self.registry.for_role(role), StudioAgent)

    def test_should_put_studios_agent_on_the_team_without_named_agents(self) -> None:
        self.assertEqual(self.registry.teammates, {AgentSlug.AGENT: StudioAgent})
        self.assertEqual(self.registry.team, {})

    def test_should_give_a_role_to_the_named_agent_in_it(self) -> None:
        self.registry.register(_Lead)

        self.assertIs(self.registry.for_role(AgentRole.EM), _Lead)
        self.assertIs(self.registry.for_role(AgentRole.STAFF), StudioAgent)

    def test_should_keep_an_agent_for_hiring_teams_off_the_project_team(self) -> None:
        self.registry.register(_Lead, _Recruiter)

        self.assertEqual(list(self.registry.teammates), [_Lead.slug])
        self.assertIn(_Recruiter.slug, self.registry.team)

    def test_should_refuse_a_slug_no_agent_has(self) -> None:
        self.assertIsNone(self.registry.find('adaeze'))
        with self.assertRaises(UnknownAgentError):
            self.registry.get('adaeze')
