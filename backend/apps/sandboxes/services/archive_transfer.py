"""`ArchiveTransfer` — a volume to the bucket and back, sealed with its own key.

The bytes move between the launcher and the bucket, through URLs signed here
for one object each; nothing of an archive passes through the backend. What
the archive belongs to, a box or a project's base, is the caller's.
"""

from __future__ import annotations

import base64
import logging
import math
import os
from typing import TYPE_CHECKING

from utils.secret_box import SecretBox

from apps.sandboxes.services.archive_bucket import ArchiveBucket

if TYPE_CHECKING:
    from services.developer.container import ContainerEngine

logger = logging.getLogger(__name__)

__all__ = ['ArchiveTransfer']

#: An archive goes up in parts this big, each held in the launcher's memory
#: while it is sent. The bucket wants at least 5 MiB from every part but the last.
PART_BYTES = 64 * 1024 * 1024

#: Parts signed beyond the volume's size: packing seldom grows a volume, and an
#: upload that outgrew its parts fails rather than coming out short.
PART_MARGIN = 1.1


class ArchiveTransfer:
    def __init__(self, *, engine: 'ContainerEngine | None' = None, bucket: ArchiveBucket | None = None) -> None:
        self._engine = engine
        self._bucket = bucket or ArchiveBucket()

    def available(self) -> bool:
        """Whether volumes can go to the bucket and back here: a bucket, and
        an engine that moves them."""
        return ArchiveBucket.configured() and self.engine.moves_disks

    def upload(self, ref_id: str, key: str) -> tuple[str, int]:
        """Upload the volume of row `ref_id` to `key`, sealed with a key of its
        own. Answers that key, sealed with the instance's, and the volume's
        bytes. The volume is kept. Raises `ContainerError` when there is no
        volume, or what the move raised, having aborted the upload."""
        from services.developer.container import ContainerError

        size = self.engine.disks().get(ref_id)
        if size is None:
            raise ContainerError(f'no volume for {ref_id}')
        secret = os.urandom(32)
        upload_id = self._bucket.begin(key)
        try:
            etags = self.engine.archive_disk(
                ref_id, part_urls=self._bucket.part_urls(key, upload_id, self._parts_for(size)),
                key=secret, part_bytes=PART_BYTES,
            )
            self._bucket.complete(key, upload_id, etags)
        except Exception:
            self._bucket.abort(key, upload_id)
            raise
        return SecretBox.default().seal(base64.b64encode(secret).decode('ascii')), size

    def download(self, ref_id: str, key: str, sealed: str) -> None:
        """Bring the archive at `key` into a fresh volume for row `ref_id`.
        Raises `ContainerError` when it could not, leaving no volume."""
        secret = base64.b64decode(SecretBox.default().open(sealed))
        self.engine.restore_disk(ref_id, url=self._bucket.read_url(key), key=secret)

    def delete(self, key: str) -> None:
        """Never raises: an archive left behind costs storage, not a run."""
        try:
            self._bucket.delete(key)
        except Exception:
            logger.warning('sandbox: could not delete the archive %s', key, exc_info=True)

    @property
    def engine(self) -> 'ContainerEngine':
        if self._engine is None:
            from services.developer.container import ContainerEngine

            self._engine = ContainerEngine.default()
        return self._engine

    @staticmethod
    def _parts_for(size: int) -> int:
        return max(1, math.ceil(size * PART_MARGIN / PART_BYTES) + 1)
