"""`BoardNumber` — what counts as a number on a board, such as a position: an int or a float, never a bool."""

from __future__ import annotations

from typing import Any

__all__ = ['BoardNumber']


class BoardNumber:
    LIMIT = 1e7

    @classmethod
    def is_one(cls, value: Any) -> bool:
        return isinstance(value, (int, float)) and not isinstance(value, bool) and abs(value) < cls.LIMIT
