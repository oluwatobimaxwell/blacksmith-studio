from __future__ import annotations

import logging

from celery import shared_task

logger = logging.getLogger(__name__)

__all__ = ['check_database_sizes']


@shared_task(name='previews.database_sizes')
def check_database_sizes() -> int:
    """Each preview database held to its size. Nothing where previews are off."""
    from apps.previews.services import PreviewConfig, PreviewDatabaseSizes, PreviewHostError

    if not PreviewConfig.load().available:
        return 0
    try:
        return PreviewDatabaseSizes().check()
    except PreviewHostError as exc:
        logger.warning('previews: database sizes skipped, host unreachable: %s', exc.reason)
        return 0
