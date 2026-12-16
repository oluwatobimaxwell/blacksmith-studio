"""Sections that surface the agent's own identity / role.

`PersonaHeaderSection` is the persona footer the agent renders for
every channel; `RolePromptSection` delegates to the agent's own
`build_role_prompt(ctx)` for channel-specific role behaviour.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.ai.framework.context import AgentContext
from apps.ai.framework.persona import AgentPersona
from apps.ai.framework.prompt_sections.base import PromptSection

if TYPE_CHECKING:
    from apps.ai.framework.agent import BaseAgent


class PersonaHeaderSection(PromptSection):
    def __init__(self, persona: AgentPersona) -> None:
        self._persona = persona

    def render(self, ctx: AgentContext) -> str:
        return self._persona.to_header()


class RolePromptSection(PromptSection):
    """Delegates to the agent's own `build_role_prompt(ctx)` — that's
    where channel-specific role behaviour lives."""

    def __init__(self, agent: 'BaseAgent') -> None:
        self._agent = agent

    def render(self, ctx: AgentContext) -> str:
        return self._agent.build_role_prompt(ctx)
