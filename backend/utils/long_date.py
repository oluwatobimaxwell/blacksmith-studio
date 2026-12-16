"""A date as people write it in a sentence."""

from __future__ import annotations

from datetime import date

__all__ = ['long_date']


def long_date(value: date) -> str:
    """"20 October 2026"."""
    return f'{value.day} {value:%B %Y}'
