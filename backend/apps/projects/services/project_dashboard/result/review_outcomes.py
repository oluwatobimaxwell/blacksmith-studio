from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class ReviewOutcomes:
    approved: int
    changes_requested: int
    pending_or_incomplete: int
