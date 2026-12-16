"""A person's name as screens and messages show it."""

from __future__ import annotations

__all__ = ['display_name']


def display_name(user) -> str:
    """Full name when set, else the email as a stable fallback."""
    full = f'{user.first_name} {user.last_name}'.strip()
    return full or user.email
