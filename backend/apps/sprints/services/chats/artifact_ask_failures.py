"""`ArtifactAskFailures` — an ask from inside an artifact the agent could not take up, or whose turn failed, told where
it was asked: in each of the person's comment threads still waiting on the agent, and on the artifact's open screens."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from apps.projects.artifacts.comments.artifact_threads import ArtifactThreads
from apps.realtime_v2.bus import RealtimeBus

if TYPE_CHECKING:
    from apps.projects.models import ProjectDocument

__all__ = ['AGENT_FAILED_ACTION', 'ArtifactAskFailures']

AGENT_FAILED_ACTION = 'agent_failed'


class ArtifactAskFailures:
    def report(self, document: ProjectDocument, user: Any, reason: str, *, agent_slug: str, announce: bool) -> None:
        """`announce` tells the open screens too; left off where the person already hears it, as a refused request."""
        threads = ArtifactThreads(document)
        for thread in threads.listed().filter(created_by_user=user, asks_agent=True):
            if thread.awaiting_agent:
                threads.reply(thread, f'I could not work on this: {reason}', agent_slug=agent_slug)
        if announce:
            RealtimeBus.document.publish(
                document.project_id, AGENT_FAILED_ACTION, document_id=str(document.pk), reason=reason
            )
