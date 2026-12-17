from __future__ import annotations

from utils.refusal import Refusal

__all__ = ['PreviewError']


class PreviewError(Refusal):
    """Something a person asked for that cannot be done. The message is
    theirs to read; `status` is the HTTP answer it becomes."""

    status = 400
