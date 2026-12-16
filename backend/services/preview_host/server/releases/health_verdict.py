from __future__ import annotations

__all__ = ['HealthVerdict']


class HealthVerdict:
    """Where a new container stands while a release waits on it."""

    READY = 'ready'
    PENDING = 'pending'
    FAILED = 'failed'
