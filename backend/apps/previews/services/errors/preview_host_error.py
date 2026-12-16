from __future__ import annotations

__all__ = ['PreviewHostError']


class PreviewHostError(Exception):
    """The preview host refused or could not be reached. The reason is
    the host's, for the log; `logs` is the app's own output, if any."""

    def __init__(self, reason: str, *, status: int = 0, logs: str = '') -> None:
        super().__init__(reason)
        self.reason = reason
        self.status = status
        self.logs = logs
