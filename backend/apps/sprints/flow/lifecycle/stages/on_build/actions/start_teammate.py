"""`StartTeammate` — start the AI teammate on the ticket's branch. Not built yet."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class StartTeammate(BaseAction):
    kind = FlowActionKind.AGENT
    summary = "Start the AI teammate on the ticket's branch."
