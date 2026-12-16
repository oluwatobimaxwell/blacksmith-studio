from __future__ import annotations

from django.db import models

__all__ = ['RuntimeState']


class RuntimeState(models.TextChoices):
    """How what an environment serves is running, from what its servers last reported."""

    #: Nothing of it is served.
    NONE = 'none', 'None'
    #: Every service it serves runs, passing its health check where it has one.
    RUNNING = 'running', 'Running'
    #: Served, but some of its services are not running, fail their health check, or sit on a server that is offline.
    DEGRADED = 'degraded', 'Degraded'
    #: Served on paper, but its server is offline or none of its services runs.
    DOWN = 'down', 'Down'

    @classmethod
    def rank(cls, state: str) -> int:
        """How much it needs looking at, least first: none, running, degraded, down."""
        return list(cls).index(cls(state))
