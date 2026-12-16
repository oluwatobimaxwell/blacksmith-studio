from __future__ import annotations

__all__ = ['HostError']


class HostError(Exception):
    """A refusal with the HTTP status and short reason the caller reads."""

    def __init__(self, reason: str, status: int = 502, *, logs: str = '') -> None:
        super().__init__(reason)
        self.reason = reason[:500]
        self.status = status
        self.logs = logs

    @classmethod
    def from_exception(cls, exc: Exception, status: int = 502) -> 'HostError':
        return cls(str(exc).strip() or type(exc).__name__, status)
