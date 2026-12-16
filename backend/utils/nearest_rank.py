"""`nearest_rank([1, 2, 3, 4], 0.9)` → `4`: the value a share of a sorted list is at or under, by nearest rank."""

from __future__ import annotations

import math
from typing import Sequence, TypeVar

__all__ = ['nearest_rank']

T = TypeVar('T')


def nearest_rank(ordered: Sequence[T], share: float) -> T:
    """`ordered` sorted and not empty."""
    return ordered[max(0, math.ceil(share * len(ordered)) - 1)]
