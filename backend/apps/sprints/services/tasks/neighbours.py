from __future__ import annotations

from dataclasses import dataclass

from apps.sprints.models import Task


@dataclass(frozen=True)
class Neighbours:
    """The tickets either side of one on its board."""

    previous: Task | None
    next: Task | None
