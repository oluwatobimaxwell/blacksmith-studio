from __future__ import annotations

import logging

from apps.projects.models import Project
from apps.sprints.flow.services.flow_board import FlowBoard
from apps.sprints.flow.services.flow_mode import FlowMode

logger = logging.getLogger(__name__)


class FlowBoardLive:
    """A Flow board's columns, waits and limits, sent whole to the project's tabs on the sprint channel, so open
    boards show the newest. Who a ticket waits on goes to everyone; each tab picks out its own."""

    def publish(self, project: Project) -> None:
        """Never raises: the rows are the record."""
        from apps.realtime_v2 import RealtimeBus

        from apps.sprints.flow.serializers.flow_board_serializer import FlowBoardSerializer

        if not FlowMode.applies(project):
            return
        try:
            RealtimeBus.sprint.publish(
                project.pk, 'flow_board', board=FlowBoardSerializer(FlowBoard().read(project)).data
            )
        except Exception:
            logger.warning('flow: could not send the board of project %s', project.pk, exc_info=True)
