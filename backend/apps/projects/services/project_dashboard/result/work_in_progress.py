from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class WorkInProgress:
    """What is open across every active sprint of the project."""

    active_sprints: int
    todo: int
    in_progress: int
    in_review: int
    blocked: int
