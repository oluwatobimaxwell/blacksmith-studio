"""`HandBackFindings` — give the teammate what Test or Deploy found. Not built yet."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.actions.base_action import BaseAction
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.models import TaskStatus
from apps.sprints.models.enums.flow_action_kind import FlowActionKind


class HandBackFindings(BaseAction):
    kind = FlowActionKind.AGENT
    summary = 'Give the teammate what Test or Deploy found.'

    def applies(self, step: FlowStep) -> bool:
        return step.source in (TaskStatus.TEST, TaskStatus.DEPLOY)
