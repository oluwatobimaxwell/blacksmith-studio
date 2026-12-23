from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class FlowWait:
    """A ticket waiting on one person, for what, and since when."""

    task_id: str
    user_id: int
    reason: str
    since: datetime
