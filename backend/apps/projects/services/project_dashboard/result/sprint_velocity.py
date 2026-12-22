from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from uuid import UUID


@dataclass(frozen=True)
class SprintVelocity:
    """One sprint live during the window: its whole scope as
    `planned`, and what was done inside the window as `shipped`."""

    sprint_id: UUID
    number: int
    code: str
    name: str
    status: str
    start_date: date
    end_date: date
    planned: int
    shipped: int
