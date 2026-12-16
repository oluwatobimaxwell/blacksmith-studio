"""`CanvasAgentActivity` — tells a whiteboard's open screens the agent is at work on it: once as it starts a write, and
again with the area the write touches once it is built, so the board can show where it works before the board itself
arrives."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from apps.realtime_v2.bus import RealtimeBus

if TYPE_CHECKING:
    from apps.projects.models import ProjectDocument

__all__ = ['AGENT_BOARD_ACTION', 'CanvasAgentActivity']

AGENT_BOARD_ACTION = 'agent_board'


class CanvasAgentActivity:
    @staticmethod
    def working(document: ProjectDocument, claim: dict[str, float] | None = None) -> None:
        payload: dict[str, Any] = {'document_id': str(document.pk), 'claim': claim}
        RealtimeBus.document.publish(document.project_id, AGENT_BOARD_ACTION, **payload)
