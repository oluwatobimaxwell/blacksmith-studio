"""`BaseRule` — one thing a ticket needs before it enters a stage. A stage class lists its rules in order; each
raises `TaskMutationError` with the reason it refuses."""

from __future__ import annotations

from typing import ClassVar

from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep


class BaseRule:
    #: About what the ticket has (an approval, an owner), so read by `FlowEntry.ready`; room and checks are not.
    readiness: ClassVar[bool] = False
    #: `force` takes a move past it: the work moving on by itself does not wait on a check it reported.
    forced_past: ClassVar[bool] = False

    def check(self, step: FlowStep) -> None:
        raise NotImplementedError
