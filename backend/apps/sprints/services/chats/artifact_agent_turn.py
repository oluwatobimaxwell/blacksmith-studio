"""`ArtifactAgentTurn` — tells an artifact's open screens the agent has taken up something asked from inside it, whether
it is still waiting to start, and when it has finished, so the artifact can show it at work for the whole turn, not
only while it writes."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.realtime_v2.bus import RealtimeBus

if TYPE_CHECKING:
    from apps.projects.models import ProjectDocument

__all__ = ['AGENT_TURN_ACTION', 'ArtifactAgentTurn']

AGENT_TURN_ACTION = 'agent_turn'


class ArtifactAgentTurn:
    @staticmethod
    def started(document: ProjectDocument, *, waiting: bool) -> None:
        """The turn is taken up: `waiting` while it has no machine yet, then not once it runs."""
        ArtifactAgentTurn._publish(document, working=True, waiting=waiting)

    @staticmethod
    def ended(document: ProjectDocument) -> None:
        ArtifactAgentTurn._publish(document, working=False, waiting=False)

    @staticmethod
    def _publish(document: ProjectDocument, *, working: bool, waiting: bool) -> None:
        RealtimeBus.document.publish(
            document.project_id, AGENT_TURN_ACTION, document_id=str(document.pk), working=working, waiting=waiting
        )
