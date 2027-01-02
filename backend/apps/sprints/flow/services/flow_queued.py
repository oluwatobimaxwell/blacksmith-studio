from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class FlowQueued:
    """A ticket waiting in a stage's queue (`StageQueue`): the stage, its place in line, and whether it is blocked, so
    passed over until it is unblocked."""

    task_id: str
    stage: str
    place: int
    blocked: bool
    #: Who asked for the move: they, or somebody who manages the project's sprints, may stop it waiting.
    asked_by_id: int | None
