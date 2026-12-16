"""`ServiceMoveFailed` — a service that could not be moved to another node, in a sentence naming it."""

from __future__ import annotations

__all__ = ['ServiceMoveFailed']


class ServiceMoveFailed(Exception):
    pass
