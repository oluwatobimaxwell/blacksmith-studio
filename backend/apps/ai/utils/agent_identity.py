"""Who an agent is, from its persona: the one place its name lives, so renaming an agent is a single edit in its
`persona.py`."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.ai.agent_registry import agent_registry
from apps.ai.agent_slugs import AgentSlug
from apps.ai.team_duties import TeamDuties

if TYPE_CHECKING:
    from apps.ai.framework.persona import AgentPersona

__all__ = ['agent_display_label', 'agent_display_name', 'agent_name_or', 'duty_holder_name', 'persona_for']


def persona_for(slug: str) -> 'AgentPersona':
    return agent_registry.get(slug).persona


def agent_name_or(slug: str, fallback: str) -> str:
    """The persona's name for a slug, or `fallback` when no agent has it."""
    agent = agent_registry.find(slug)
    return agent.persona.name if agent is not None else fallback


def agent_display_name(role_key: str) -> str:
    """The display name for an agent, resolved from its persona by
    ROLE at runtime — `agent_display_name('em')` returns whoever
    currently fills the EM seat. Use this anywhere one agent's prompt
    or copy needs to name another so a rename stays a single edit in
    the target's `persona.py` and callers never touch the slug. Role
    is matched case-insensitively ('em' == 'EM'). Studio's agent when
    no named agent fills that role."""
    return agent_registry.for_role(role_key.lower()).persona.name


def duty_holder_name(duty: str) -> str:
    """The name of whoever holds a `TeamDuty`."""
    return agent_display_name(TeamDuties.role_for(duty))


def agent_display_label(slug: str) -> str:
    """Full display label for an agent by SLUG — `'<name> (<role tag>)'`,
    e.g. `'Adaeze (EM)'`. The name comes from the persona (the single
    source of truth for who fills the seat); the short role tag comes
    from the `AgentSlug` label. Used by notification / email copy that
    shows both. Degrades to name-only, tag-only, or a title-cased slug
    when either half is missing."""
    slug = (slug or '').strip().lower()
    if not slug:
        return ''
    try:
        name = persona_for(slug).name
    except Exception:
        name = None
    try:
        tag = AgentSlug(slug).label
    except ValueError:
        tag = None
    if name and tag:
        return f'{name} ({tag})'
    return name or tag or slug.replace('_', ' ').title()
