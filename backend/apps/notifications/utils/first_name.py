"""How an email greets someone."""

from __future__ import annotations

__all__ = ['first_name']


def first_name(user) -> str:
    """Their first name, or "there" for "Hi there"."""
    return (user.first_name or '').strip() or 'there'
