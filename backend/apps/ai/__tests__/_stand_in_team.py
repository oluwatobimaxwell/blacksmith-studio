"""Named agents for tests about a project that has several of them, standing in for whichever a product registers."""

from __future__ import annotations

from dataclasses import replace
from unittest import mock

from apps.ai.agent_registry import agent_registry
from apps.ai.agent_roles import AgentRole
from apps.ai.agent_slugs import AgentSlug
from apps.ai.framework.agent import BaseAgent
from studio.agent import StudioAgent

__all__ = ['StandInTeam']

_ROLES = {
    AgentSlug.ADAEZE: (AgentRole.EM, 'Engineering Manager'),
    AgentSlug.MAYA: (AgentRole.TL, 'Tech Lead'),
    AgentSlug.LARS: (AgentRole.STAFF, 'Staff Engineer'),
    AgentSlug.TUNDE: (AgentRole.SENIOR_BE, 'Senior Backend Engineer'),
    AgentSlug.RAVI: (AgentRole.SENIOR_FE, 'Senior Frontend Engineer'),
    AgentSlug.ROSA: (AgentRole.SENIOR_DB, 'Senior Database Engineer'),
    AgentSlug.NALEDI: (AgentRole.PM, 'Product Manager'),
    AgentSlug.MEI: (AgentRole.DESIGNER, 'Product Designer'),
    AgentSlug.YUSUF: (AgentRole.DEVOPS, 'DevOps Engineer'),
    AgentSlug.ALEKS: (AgentRole.SECURITY, 'Security Engineer'),
    AgentSlug.FARAH: (AgentRole.QA, 'QA Engineer'),
}


class StandInTeam:
    """Mixin for test cases, put before the test case class."""

    @classmethod
    def setUpClass(cls) -> None:
        team = {slug.value: cls._stand_in(slug, *role) for slug, role in _ROLES.items()}
        cls.enterClassContext(mock.patch.object(agent_registry, '_team', team))
        super().setUpClass()

    @staticmethod
    def _stand_in(slug: AgentSlug, role_key: AgentRole, title: str) -> type[BaseAgent]:
        return type(f'{slug.name.title()}StandIn', (StudioAgent,), {
            'slug': slug.value, 'role_key': role_key, 'is_project_teammate': True,
            'persona': replace(StudioAgent.persona, name=slug.value.title(), role=title),
        })
