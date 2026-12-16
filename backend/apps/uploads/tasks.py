"""Uploads' scheduled work."""

from celery import shared_task

__all__ = ['sweep_abandoned_uploads']


@shared_task(name='uploads.sweep_abandoned')
def sweep_abandoned_uploads() -> int:
    """Files uploaded a day ago and never attached, removed."""
    from apps.uploads.services import UploadSweep

    return UploadSweep().run()
