"""`ChecksPassed` — a ticket moves on only once the checks before the stage passed: to Test once its code review and CI
pass on the latest commit, to Deploy once its test cases pass too (`FlowStageRoute.refusal_to_enter`)."""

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
