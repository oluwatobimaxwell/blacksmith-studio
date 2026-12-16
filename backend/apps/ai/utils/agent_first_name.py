"""A teammate's first name, from its slug."""

from __future__ import annotations

__all__ = ['agent_first_name']


def agent_first_name(slug: str) -> str:
    """"Adaeze" for `adaeze`; "A teammate" for a slug no agent claims."""
    from apps.ai.agent_registry import UnknownAgentError, agent_registry

    try:
        return agent_registry.get(slug).persona.name.split()[0]
    except (UnknownAgentError, AttributeError, IndexError):
        return 'A teammate'
