from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from uuid import UUID


@dataclass(frozen=True)
class StatusStay:
    """One ticket in one status, from the moment it entered to the moment it left."""

    task_id: UUID
    status: str
    entered_at: datetime
    left_at: datetime

    @property
    def hours(self) -> float:
        return max(0.0, (self.left_at - self.entered_at).total_seconds() / 3600)
