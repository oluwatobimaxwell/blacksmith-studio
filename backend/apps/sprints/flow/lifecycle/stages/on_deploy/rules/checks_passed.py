"""`ChecksPassed` — a ticket moves to Deploy once its code review, CI and test cases pass."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.rules.base_rule import BaseRule
from apps.sprints.services.exceptions import TaskMutationError


class ChecksPassed(BaseRule):
    forced_past = True

    def check(self, step: FlowStep) -> None:
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

        refusal = TaskStageRouter().refusal_to_enter(step.task, step.target)
        if refusal:
            raise TaskMutationError(refusal)
