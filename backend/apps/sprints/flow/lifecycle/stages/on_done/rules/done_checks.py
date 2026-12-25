"""`DoneChecks` — a ticket closes once `DoneGates` let it: its test cases, its CI and its pull request. The reminder to
merge, if any, is kept on the move."""

from __future__ import annotations

from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.rules.base_rule import BaseRule
from apps.sprints.flow.lifecycle.status_change.done_gates import DoneGates


class DoneChecks(BaseRule):
    forced_past = True

    def check(self, step: FlowStep) -> None:
        step.move.merge_warning = DoneGates().check(step.task, completion_note=step.move.completion_note)
