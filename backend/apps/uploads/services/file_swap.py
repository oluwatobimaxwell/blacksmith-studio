"""`FileSwap` — putting an uploaded file on a record's file field, or
taking it off. The old file and its upload go with it."""

from __future__ import annotations

import logging
from typing import Any

from apps.uploads.models import Upload
from apps.uploads.services.bucket import Bucket
from apps.uploads.services.upload_attach import UploadAttach

__all__ = ['FileSwap']

logger = logging.getLogger(__name__)


class FileSwap:
    """Raises `UploadRefused` when the upload is not the person's, not for
    `purpose`, or not the file that was granted."""

    def __init__(self, bucket: Bucket | None = None) -> None:
        self._bucket = bucket or Bucket()
        self._attach = UploadAttach(self._bucket)

    def replace(
        self, record: Any, field: str, *, user: Any, purpose: str, owner_id: str, upload_id: str | None
    ) -> None:
        """`upload_id` is the file now in the bucket; None takes it off."""
        key = ''
        if upload_id is not None:
            [upload] = self._attach.take(user=user, purpose=purpose, owner_id=owner_id, upload_ids=[str(upload_id)])
            key = upload.key
        self.discard(getattr(record, field).name)
        getattr(record, field).name = key
        record.save(update_fields=[field])

    def discard(self, old: str) -> None:
        """A file nothing points at any more, out of the bucket, and its grant with it."""
        if not old:
            return
        try:
            self._bucket.delete(old)
        except Exception:
            logger.warning('file swap: could not remove %s', old, exc_info=True)
        Upload.objects.filter(key=old).delete()
