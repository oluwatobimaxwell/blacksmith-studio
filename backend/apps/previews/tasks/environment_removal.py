from __future__ import annotations

from celery import shared_task

__all__ = ['remove_environment']


@shared_task(name='previews.remove_environment', autoretry_for=(Exception,), retry_backoff=60, max_retries=5)
def remove_environment(ref: str) -> None:
    """An environment off the preview node, once its row is gone."""
    from apps.previews.services import PreviewConfig, PreviewHostClient

    if PreviewConfig.load().available:
        PreviewHostClient().remove(ref)
