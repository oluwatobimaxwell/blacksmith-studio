"""`SpecApproved` — a ticket moves to Build once its spec is approved."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.rules.base_rule import BaseRule
from apps.sprints.services.exceptions import TaskMutationError


class SpecApproved(BaseRule):
    readiness = True

    def check(self, step: FlowStep) -> None:
        if not step.task.spec_approved_at:
            raise TaskMutationError('Approve the spec before the ticket moves to Build.')
