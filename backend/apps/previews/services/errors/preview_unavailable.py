from __future__ import annotations

from apps.previews.services.errors.preview_error import PreviewError

__all__ = ['PreviewUnavailable']


class PreviewUnavailable(PreviewError):
    """This project cannot have a preview; the message says why."""

    status = 409
