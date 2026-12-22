from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class StageTime:
    """How long tickets stayed in one status, over the stays that ended in the window."""

    status: str
    median_hours: float
    p90_hours: float
    sample_size: int
