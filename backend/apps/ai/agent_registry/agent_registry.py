"""`AgentRegistry`: the agents this product has."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.ai.agent_roles import AgentRole
from apps.ai.agent_registry.unknown_agent_error import UnknownAgentError

if TYPE_CHECKING:
    from apps.ai.framework.agent import BaseAgent

__all__ = ['AgentRegistry']


class AgentRegistry:
    """Blacksmith Studio's own agent, and any named agents a product registers when it starts. Studio's agent is kept out
    of `team`, and fills any role no named agent does."""

    def __init__(self) -> None:
        self._team: dict[str, type[BaseAgent]] = {}

    def register(self, *agent_classes: type[BaseAgent]) -> None:
        self._team.update({agent_cls.slug: agent_cls for agent_cls in agent_classes})

    @property
    def team(self) -> dict[str, type[BaseAgent]]:
        """The named agents, by slug."""
        return dict(self._team)

    @property
    def teammates(self) -> dict[str, type[BaseAgent]]:
        """Who is on a project's team, by slug: the named agents, or Studio's agent where there are none. Every roster,
        mention list and assignee reads this, so an agent working for a hiring team never turns up there."""
        named = {slug: agent_cls for slug, agent_cls in self._team.items() if agent_cls.is_project_teammate}
        studio_agent = self._studio_agent()
        return named or {studio_agent.slug: studio_agent}

    def find(self, slug: str) -> type[BaseAgent] | None:
        studio_agent = self._studio_agent()
        return studio_agent if slug == studio_agent.slug else self._team.get(slug)

    def get(self, slug: str) -> type[BaseAgent]:
        agent_cls = self.find(slug)
        if agent_cls is None:
            raise UnknownAgentError(f'No agent registered for slug: {slug!r}')
        return agent_cls

    def filling(self, role_key: str) -> type[BaseAgent] | None:
        """The named agent in a role ('em', 'pm', 'tl', ...), if there is one."""
        return next((agent_cls for agent_cls in self._team.values() if agent_cls.role_key == role_key), None)

    def for_role(self, role_key: str) -> type[BaseAgent]:
        """Who does a role's work: the named agent in it, or Studio's agent."""
        return self.filling(role_key) or self._studio_agent()

    def slug_for_role(self, role_key: str | None) -> str:
        """The slug of who does a role's work; the planner's, who answers about anything, when no role is asked for."""
        return self.for_role(role_key or AgentRole.EM).slug

    @staticmethod
    def _studio_agent() -> type[BaseAgent]:
        # Its tools import the app's models, which are not loaded when this is.
        from studio.agent import StudioAgent

        return StudioAgent
