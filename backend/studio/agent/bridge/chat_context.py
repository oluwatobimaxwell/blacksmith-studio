"""`ChatContext` — the studio context of a turn in the app's chat or on a call, from the agent framework's own."""

from __future__ import annotations

from typing import TYPE_CHECKING

from studio.agent.tools.base import StudioContext, Surface
from studio.agent.bridge.agent_personas import AgentPersonas
from studio.agent.bridge.held_capabilities import HeldCapabilities

if TYPE_CHECKING:
    from apps.ai.framework.context import AgentContext

__all__ = ['ChatContext']


class ChatContext:
    @staticmethod
    def of(ctx: AgentContext) -> StudioContext:
        conversation = ctx.conversation
        return StudioContext(
            user=ctx.user,
            project=ctx.project,
            surface=Surface.CHAT,
            holds=HeldCapabilities.of(ctx.user, ctx.project),
            task=getattr(conversation, 'task', None),
            conversation=conversation,
            run=ctx.run,
            message=ctx.message,
            agent_name=AgentPersonas.name,
            review_header=AgentPersonas.review_header,
            call_id=ctx.call_id or '',
            agent_slug=ctx.acting_agent_slug or '',
            latest_view=ctx.latest_view if conversation is not None else {},
        )
