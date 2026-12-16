"""`ArtifactFiles` — the files artifacts keep, in the bucket. Bytes go there straight from whoever holds them: the app
and a sandbox PUT to a signed link and are taken here by their upload; only a file made on the server is written
from it. Every file is kept as plain text, so opening its link shows it rather than running it."""

from __future__ import annotations

from typing import Any
from uuid import uuid4

from django.db import transaction

from apps.uploads.enums import UploadPurpose
from apps.uploads.services.bucket import Bucket
from apps.uploads.services.file_swap import FileSwap
from apps.uploads.services.upload_limits import MB, UploadLimits

from apps.projects.artifacts.artifact_writer import ArtifactWriter
from apps.projects.artifacts.exceptions import ArtifactRefused
from apps.projects.artifacts.stored_file import StoredFile
from apps.projects.artifacts.writer_uploads import WriterUploads

__all__ = ['ArtifactFiles']


class ArtifactFiles:
    PURPOSE = UploadPurpose.ARTIFACT
    #: How the bucket keeps every artifact file.
    STORED_AS = 'text/plain'

    def __init__(self, bucket: Bucket | None = None) -> None:
        self._bucket = bucket or Bucket()

    def store(self, *, project: Any, name: str, text: str, content_type: str) -> StoredFile:
        """A file made on the server, written from it. Held to the same size as an upload."""
        limit = UploadLimits.for_purpose(self.PURPOSE)
        if len(text.encode('utf-8')) > limit.max_bytes:
            raise ArtifactRefused(f'This is over {limit.max_bytes // MB} MB, the most a page can hold.')
        if not self._bucket.configured():
            raise ArtifactRefused('This cannot be saved here: no file storage is set up.')
        key = f'{self.PURPOSE}/{project.pk}/{uuid4()}/{name}'
        size = self._bucket.put_text(key, text, content_type=self.STORED_AS)
        return StoredFile(key=key, name=name, size=size, content_type=content_type, text=text)

    def take(self, *, writer: ArtifactWriter, upload_id: str, content_type: str) -> StoredFile:
        """A file put in the bucket from the app or a sandbox, checked as every upload is and attached."""
        upload = WriterUploads(self._bucket).take(writer=writer, purpose=self.PURPOSE, upload_id=upload_id)
        text = self._bucket.read_text(upload.key)
        return StoredFile(key=upload.key, name=upload.name, size=upload.size, content_type=content_type, text=text)

    def read(self, key: str) -> str:
        return self._bucket.read_text(key)

    def discard_replaced(self, old: str, new: str) -> None:
        """The file a save moved off, out of the bucket once the save is kept."""
        if old and old != new:
            transaction.on_commit(lambda: FileSwap(self._bucket).discard(old))
