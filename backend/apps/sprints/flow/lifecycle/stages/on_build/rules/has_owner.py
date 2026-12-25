"""`HasOwner` — a ticket moves to Build once somebody owns it."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.rules.base_rule import BaseRule
from apps.sprints.services.exceptions import TaskMutationError


class HasOwner(BaseRule):
    readiness = True

    def check(self, step: FlowStep) -> None:
        if step.task.assignee_user_id is None:
            raise TaskMutationError('Give this ticket an owner before it moves to Build.')
