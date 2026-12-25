"""`StopTeammate` — stop the teammate's turn and free its sandbox. Not built yet."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class StopTeammate(BaseAction):
    kind = FlowActionKind.AGENT
    summary = "Stop the teammate's turn and free its sandbox."
