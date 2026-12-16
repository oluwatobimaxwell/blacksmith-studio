"""`SwarmUnreachable` — a server that could not join its infrastructure's swarm."""

from __future__ import annotations

__all__ = ['SwarmUnreachable']


class SwarmUnreachable(Exception):
    """Why, in a sentence for the page."""
