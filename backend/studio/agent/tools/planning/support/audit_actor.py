"""`AuditActor` — who a planning change is made by, and where from, for the project's audit trail (`SprintEvent`)."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.sprints.services import ActorContext

if TYPE_CHECKING:
    from studio.agent.tools.base import StudioContext

__all__ = ['AuditActor']


class AuditActor:
    @staticmethod
    def of(ctx: StudioContext) -> ActorContext:
        """The person, the agent speaking, and the conversation or, failing that, the call the change came from."""
        conversation_id = ctx.conversation.id if ctx.conversation is not None else None
        return ActorContext(
            user=ctx.user,
            agent_slug=ctx.agent_slug,
            source_conversation_id=conversation_id,
            source_call_id=None if conversation_id else (ctx.call_id or None),
            turn=ctx.turn,
        )
