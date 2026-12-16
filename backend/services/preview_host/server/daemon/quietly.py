from __future__ import annotations

import logging
from typing import Any, Callable

logger = logging.getLogger(__name__)

__all__ = ['Quietly']


class Quietly:
    """Cleanup that must not stop the cleanup after it."""

    @staticmethod
    def run(action: Callable[..., Any], *args: Any, **kwargs: Any) -> None:
        try:
            action(*args, **kwargs)
        except Exception as exc:
            logger.warning('preview host: cleanup step failed: %s', exc)
