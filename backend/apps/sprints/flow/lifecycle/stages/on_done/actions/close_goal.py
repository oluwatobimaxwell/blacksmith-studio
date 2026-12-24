"""`CloseGoal` — close the goal once its last ticket is done. Not built yet."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class CloseGoal(BaseAction):
    kind = FlowActionKind.RECORD
    summary = 'Close the goal once its last ticket is done.'

    def applies(self, step: FlowStep) -> bool:
        return step.task.goal_id is not None
