"""`SessionContext` — the studio context of a call from a code session, from its git grant's own."""

from __future__ import annotations

from typing import TYPE_CHECKING

from studio.agent.tools.base import StudioContext, Surface
from studio.agent.bridge.agent_personas import AgentPersonas
from studio.agent.bridge.held_capabilities import HeldCapabilities

if TYPE_CHECKING:
    from apps.sandboxes.services.agent_tools import AgentToolContext

__all__ = ['SessionContext']


class SessionContext:
    @staticmethod
    def of(grant: AgentToolContext) -> StudioContext:
        """The session acts for its grant's person, on its ticket or studio chat."""
        return StudioContext(
            user=grant.actor,
            project=grant.project,
            surface=Surface.CODE,
            holds=HeldCapabilities.of(grant.actor, grant.project),
            agent_name=AgentPersonas.name,
            review_header=AgentPersonas.review_header,
            task=grant.task,
            asked_ticket=grant.asked_ticket,
            session=grant.session,
            agent_slug=grant.agent_slug,
            turn=grant.turn,
            latest_view=grant.latest_view,
        )
