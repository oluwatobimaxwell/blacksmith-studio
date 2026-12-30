"""`FlowStep` — one move between two stages, as the machine runs it: what its rules and actions read."""

from __future__ import annotations

from dataclasses import dataclass

from apps.sprints.flow.lifecycle.moves.flow_move import FlowMove
from apps.sprints.models import Task


@dataclass(frozen=True)
class FlowStep:
    move: FlowMove
    #: The statuses it leaves and enters.
    source: str
    target: str

    @property
    def task(self) -> Task:
        return self.move.task

    @classmethod
    def of_run(cls, run) -> FlowStep:
        """The step a `FlowActionRun` was queued for, nobody asking."""
        return cls(FlowMove(run.task), run.from_status, run.to_status)
