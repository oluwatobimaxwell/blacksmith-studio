"""`AppDataPurger` — deleting what apps' backends kept, once nothing will ask for it again."""

from __future__ import annotations

import logging
from datetime import timedelta
from typing import ClassVar

from django.utils import timezone

from apps.studio_apps.models import AppFile, AppFileState, AppInstallation, AppStorageEntry
from apps.studio_apps.storage.app_files import AppFiles
from apps.uploads.services.bucket import Bucket

logger = logging.getLogger(__name__)

__all__ = ['AppDataPurger']


class AppDataPurger:
    """A removed installation's data goes once it is past keeping. A file granted and never put is swept after a
    day."""

    UNPUT: ClassVar[timedelta] = timedelta(days=1)

    def __init__(self, bucket: Bucket | None = None) -> None:
        self._bucket = bucket or Bucket()

    def run(self) -> dict[str, int]:
        gone = AppInstallation.objects.past_keeping()
        entries, _ = AppStorageEntry.objects.filter(installation__in=gone).delete()
        files = AppFile.objects.filter(installation__in=gone) | AppFile.objects.filter(
            state=AppFileState.GRANTED, created_at__lt=timezone.now() - self.UNPUT
        )
        removed = 0
        for file in files.select_related('installation').iterator():
            try:
                AppFiles(file.installation, self._bucket).delete(file)
            except Exception:  # noqa: BLE001 — the next run tries again
                logger.exception('app files: could not delete %s', file.key)
                continue
            removed += 1
        return {'entries': entries, 'files': removed}
