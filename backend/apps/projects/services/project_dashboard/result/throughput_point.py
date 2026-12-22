from __future__ import annotations

from dataclasses import dataclass
from datetime import date


@dataclass(frozen=True)
class ThroughputPoint:
    bucket: date
    tasks_started: int
    tasks_shipped: int
    prs_merged: int
