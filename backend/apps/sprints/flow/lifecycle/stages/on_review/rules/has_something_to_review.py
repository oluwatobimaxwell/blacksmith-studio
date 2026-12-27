"""`HasSomethingToReview` — a ticket moves to Review only with a pull request to review (`ReviewEntryGate`)."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.rules.base_rule import BaseRule
from apps.sprints.flow.lifecycle.status_change.review_entry_gate import ReviewEntryGate


class HasSomethingToReview(BaseRule):
    forced_past = True

    def check(self, step: FlowStep) -> None:
        ReviewEntryGate.check(step.task)
