"""`StudioAgent` — Blacksmith Studio's one agent. It has the capabilities it lists, and nothing of Blacksmith
Experience's: no performance records, curriculum or ceremonies, and none of the Experience agents' prompt sections."""

from __future__ import annotations

from typing import ClassVar

from apps.ai.agent_slugs import AgentSlug
from apps.ai.framework.agent import BaseAgent
from apps.ai.framework.team import Team
from apps.ai.framework.tool import Tool

from studio.agent.bridge import CHAT_ONLY, FrameworkTool
from studio.agent.prompts import PERSONA, StudioPromptBuilder
from studio.agent.tools.base import Capability, Surface, ToolRegistry

__all__ = ['StudioAgent']


class StudioAgent(BaseAgent):
    slug: ClassVar[str] = AgentSlug.AGENT
    role_key: ClassVar[str] = 'studio'
    team: ClassVar[Team] = Team.ENGINEERING
    persona = PERSONA
    chat_prompt_builder_class = StudioPromptBuilder
    is_project_teammate: ClassVar[bool] = False
    #: What the agent can do; each is a folder of tools.
    capabilities: ClassVar[list[Capability]] = list(Capability)

    def toolset_for(self, conversation_kind: str | None) -> list[type[Tool]]:
        return [FrameworkTool.of(tool_cls, channels=CHAT_ONLY) for tool_cls in ToolRegistry.tools(self.capabilities, Surface.CHAT)]
