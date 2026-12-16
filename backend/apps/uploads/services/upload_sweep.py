"""`UploadSweep` — files uploaded and never attached, removed."""

from __future__ import annotations

import logging
from datetime import datetime

from django.utils import timezone

from apps.uploads.enums import UploadState
from apps.uploads.models import Upload
from apps.uploads.services.bucket import Bucket

__all__ = ['UploadSweep']

logger = logging.getLogger(__name__)


class UploadSweep:
    def __init__(self, bucket: Bucket | None = None) -> None:
        self._bucket = bucket or Bucket()

    def run(self, now: datetime | None = None) -> int:
        """Every grant past its time and still not attached: its object and
        its row. Answers how many."""
        removed = 0
        for upload in Upload.objects.filter(state=UploadState.GRANTED, expires_at__lt=now or timezone.now()):
            try:
                self._bucket.delete(upload.key)
            except Exception:
                # Kept for the next sweep rather than forgotten with the file still there.
                logger.warning('uploads: could not remove %s', upload.key, exc_info=True)
                continue
            upload.delete()
            removed += 1
        return removed
