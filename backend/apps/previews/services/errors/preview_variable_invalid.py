from __future__ import annotations

from apps.previews.services.errors.preview_error import PreviewError

__all__ = ['PreviewVariableInvalid']


class PreviewVariableInvalid(PreviewError):
    """A variable that cannot be stored; the message says why, and `field` where."""

    status = 400

    def __init__(self, message: str, *, field: str = 'key') -> None:
        super().__init__(message)
        self.field = field
