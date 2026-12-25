"""`IntentApproved` — a ticket moves to Specs once its intent is approved."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.rules.base_rule import BaseRule
from apps.sprints.services.exceptions import TaskMutationError


class IntentApproved(BaseRule):
    readiness = True

    def check(self, step: FlowStep) -> None:
        if not step.task.intent_approved_at:
            raise TaskMutationError('Approve the intent before the ticket moves to Specs.')
