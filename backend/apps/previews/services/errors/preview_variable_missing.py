from __future__ import annotations

from apps.previews.services.messages import PreviewMessages
from apps.previews.services.errors.preview_error import PreviewError

__all__ = ['PreviewVariableMissing']


class PreviewVariableMissing(PreviewError):
    status = 404

    def __init__(self) -> None:
        super().__init__(PreviewMessages.NO_VARIABLE)
