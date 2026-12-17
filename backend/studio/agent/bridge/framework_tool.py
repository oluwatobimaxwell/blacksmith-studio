"""`FrameworkTool` — a studio tool as the app's agent framework runs it, for the chat's agents: the studio's own and
those of a product built on Studio. The framework's filters (channels, project modes, conversation kinds) are the offering
agent's to set, not the tool's."""

from __future__ import annotations

from typing import Any

from apps.ai.framework.channel import Channel
from apps.ai.framework.context import AgentContext
from apps.ai.framework.tool import Tool

from studio.agent.tools.base import Effect, StudioTool
from studio.agent.bridge.chat_context import ChatContext
from studio.agent.bridge.tool_runner import ToolRunner

__all__ = ['CHAT_ONLY', 'FrameworkTool']

#: Work tools: none belongs on a tutoring thread, which is about one concept.
_EVERY_CHANNEL = frozenset({Channel.CHAT, Channel.VOICE})
#: A tool offered in the chat alone.
CHAT_ONLY = frozenset({Channel.CHAT})


class FrameworkTool(Tool):
    #: The studio tool it runs.
    studio_tool: type[StudioTool]
    _made: dict[tuple, type[FrameworkTool]] = {}

    @classmethod
    def of(
        cls,
        studio_tool: type[StudioTool],
        *,
        channels: frozenset[Channel] = _EVERY_CHANNEL,
        project_modes: frozenset[str] | None = None,
        conversation_kinds: frozenset[str] | None = None,
        excluded_conversation_kinds: frozenset[str] | None = None,
    ) -> type[FrameworkTool]:
        """The framework's tool for a studio tool, made once for each way it is offered."""
        key = (studio_tool, channels, project_modes, conversation_kinds, excluded_conversation_kinds)
        if key not in cls._made:
            cls._made[key] = type(studio_tool.__name__, (cls,), {
                'studio_tool': studio_tool,
                'name': studio_tool.name,
                'description': studio_tool.description,
                'is_write': studio_tool.effect == Effect.WRITE,
                'channels': channels,
                'project_modes': project_modes,
                'conversation_kinds': conversation_kinds,
                'excluded_conversation_kinds': excluded_conversation_kinds,
                '__module__': __name__,
            })
        return cls._made[key]

    @property
    def input_schema(self) -> dict[str, Any]:
        return self.studio_tool.schema()

    def handle(self, ctx: AgentContext, **kwargs: Any) -> dict[str, Any]:
        return ToolRunner.run(self.studio_tool(), ChatContext.of(ctx), kwargs).to_chat()
