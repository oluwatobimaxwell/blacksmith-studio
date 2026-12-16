"""`WhiteboardImages` — the pictures on a whiteboard. The app puts each straight in the bucket and names it on the
canvas by its upload; saving the board attaches the new ones, and a board shows them through links that sign for a
while."""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

from django.core.exceptions import ValidationError
from django.db import transaction

from apps.projects.artifacts.artifact_writer import ArtifactWriter
from apps.projects.artifacts.exceptions import ArtifactRefused
from apps.projects.artifacts.writer_uploads import WriterUploads
from apps.uploads.enums import UploadPurpose
from apps.uploads.services.bucket import Bucket
from apps.uploads.services.file_swap import FileSwap

if TYPE_CHECKING:
    from apps.projects.models import ProjectDocument

__all__ = ['WhiteboardImages']

logger = logging.getLogger(__name__)


class WhiteboardImages:
    PURPOSE = UploadPurpose.WHITEBOARD_IMAGE

    def __init__(self, bucket: Bucket | None = None) -> None:
        self._bucket = bucket or Bucket()

    def kept(
        self, shown: set[str], *, current: 'ProjectDocument | None', writer: ArtifactWriter | None
    ) -> dict[str, str]:
        """The pictures the board keeps after this save, by upload, of those it `shown`: the ones it had and still shows,
        and the ones the writer has just uploaded. A picture that is neither, such as one pasted from another board, is
        left without its file. The ones it no longer shows leave the bucket once the save is kept."""
        had = self._of(current)
        kept = {upload_id: key for upload_id, key in had.items() if upload_id in shown}
        for upload_id in shown - set(had):
            key = self._taken(upload_id, writer)
            if key:
                kept[upload_id] = key
        self._discard([key for upload_id, key in had.items() if upload_id not in kept])
        return kept

    def links(self, doc: 'ProjectDocument') -> dict[str, str]:
        """Each picture's link, by its upload, for the canvas to show."""
        return {upload_id: self._bucket.get_url(key) for upload_id, key in self._of(doc).items()}

    @staticmethod
    def _of(doc: 'ProjectDocument | None') -> dict[str, str]:
        images = (doc.content or {}).get('images') if doc is not None else None
        return images if isinstance(images, dict) else {}

    def _taken(self, upload_id: str, writer: ArtifactWriter | None) -> str:
        try:
            upload = WriterUploads(self._bucket).take(writer=writer, purpose=self.PURPOSE, upload_id=upload_id)
        except (ArtifactRefused, ValidationError, ValueError):
            logger.info('whiteboard picture %s not taken', upload_id)
            return ''
        return upload.key

    def _discard(self, keys: list[str]) -> None:
        if keys:
            transaction.on_commit(lambda: self._discard_now(keys))

    def _discard_now(self, keys: list[str]) -> None:
        swap = FileSwap(self._bucket)
        for key in keys:
            swap.discard(key)
