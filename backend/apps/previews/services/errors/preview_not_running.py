from __future__ import annotations

from apps.previews.services.messages import PreviewMessages
from apps.previews.services.errors.preview_error import PreviewError

__all__ = ['PreviewNotRunning']


class PreviewNotRunning(PreviewError):
    """Nothing live to read from, or no such service on it."""

    status = 404

    def __init__(self, message: str = PreviewMessages.NOTHING_RUNNING) -> None:
        super().__init__(message)
