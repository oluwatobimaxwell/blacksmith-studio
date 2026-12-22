from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class CycleTime:
    median_hours: float | None
    p90_hours: float | None
    sample_size: int
