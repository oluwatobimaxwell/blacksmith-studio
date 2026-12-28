"""`StorableText` — text Postgres can keep: it refuses the NUL character, in a text column and in JSON alike, and a
command that printed a binary file leaves some."""

from __future__ import annotations

from typing import Any

__all__ = ['StorableText']


class StorableText:
    @staticmethod
    def of(text: str) -> str:
        return text.replace('\x00', '')

    @classmethod
    def within(cls, value: Any) -> Any:
        """Every string in a JSON value, its keys included, without the character."""
        if isinstance(value, str):
            return cls.of(value)
        if isinstance(value, dict):
            return {cls.within(key): cls.within(item) for key, item in value.items()}
        if isinstance(value, list):
            return [cls.within(item) for item in value]
        return value
