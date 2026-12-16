"""`UuidText` — whether a piece of text names a UUID."""

from __future__ import annotations

import uuid

__all__ = ['UuidText']


class UuidText:
    """For ids that arrive as text from outside (a URL, a model's tool
    call): asked before a query, so a malformed one is refused rather than
    reaching the database as an error."""

    @staticmethod
    def is_valid(value: object) -> bool:
        try:
            uuid.UUID(str(value))
        except (ValueError, TypeError, AttributeError):
            return False
        return True

    @staticmethod
    def same(value: object, other: object) -> bool:
        """Whether both name the same UUID, however each is written: case and hyphens aside."""
        try:
            return uuid.UUID(str(value)) == uuid.UUID(str(other))
        except (ValueError, TypeError, AttributeError):
            return False
