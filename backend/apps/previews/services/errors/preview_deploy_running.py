from __future__ import annotations

from apps.previews.services.messages import PreviewMessages
from apps.previews.services.errors.preview_error import PreviewError

__all__ = ['PreviewDeployRunning']


class PreviewDeployRunning(PreviewError):
    """Stopping the environment now would stop the release on its way in."""

    status = 409

    def __init__(self) -> None:
        super().__init__(PreviewMessages.DEPLOY_RUNNING)
