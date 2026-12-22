"""`median_and_p90([1.0, 2.0, 4.0])` → `(2.0, 4.0)`: the middle value and the value nine in ten are at or under,
each to one decimal."""

from __future__ import annotations

import statistics
from typing import Sequence

from utils.nearest_rank import nearest_rank

__all__ = ['median_and_p90']


def median_and_p90(ordered: Sequence[float]) -> tuple[float, float]:
    """`ordered` sorted and not empty."""
    return round(statistics.median(ordered), 1), round(nearest_rank(ordered, 0.9), 1)
