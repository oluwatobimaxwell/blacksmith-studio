from __future__ import annotations

import logging
from dataclasses import asdict

from celery import shared_task

logger = logging.getLogger(__name__)

__all__ = ['sync']


@shared_task(name='previews.sync')
def sync() -> dict:
    """The rows and the preview node into line. Nothing where previews are off."""
    from apps.previews.services import PreviewConfig, PreviewHostError, PreviewSync

    if not PreviewConfig.load().available:
        return {}
    try:
        return asdict(PreviewSync().run())
    except PreviewHostError as exc:
        logger.warning('previews: sync skipped, host unreachable: %s', exc.reason)
        return {}
