"""`AgentPersonas` — what the studio's tools read of the app's agents: an agent's name, and how it signs a review."""

from __future__ import annotations

from typing import Any

__all__ = ['AgentPersonas']


class AgentPersonas:
    @classmethod
    def name(cls, slug: str) -> str:
        """The agent's persona name, or the slug when no agent has it."""
        persona = cls._persona(slug)
        return persona.name if persona is not None else slug.capitalize()

    @classmethod
    def review_header(cls, slug: str) -> str:
        """How the agent signs a review on a pull request; nothing when no agent has the slug."""
        persona = cls._persona(slug)
        return persona.to_review_header() if persona is not None else ''

    @staticmethod
    def _persona(slug: str) -> Any:
        from apps.ai.agent_registry import agent_registry

        agent_cls = agent_registry.find(slug)
        return agent_cls.persona if agent_cls is not None else None
