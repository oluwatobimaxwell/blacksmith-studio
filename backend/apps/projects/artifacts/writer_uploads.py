"""`WriterUploads` — an upload taken for the one who writes an artifact: put in the bucket by them, on their project,
checked as every upload is and attached."""

from __future__ import annotations

from apps.uploads.exceptions import UploadRefused
from apps.uploads.models import Upload
from apps.uploads.services.bucket import Bucket
from apps.uploads.services.upload_attach import UploadAttach

from apps.projects.artifacts.artifact_writer import ArtifactWriter
from apps.projects.artifacts.exceptions import ArtifactRefused

__all__ = ['WriterUploads']


class WriterUploads:
    def __init__(self, bucket: Bucket) -> None:
        self._bucket = bucket

    def take(self, *, writer: ArtifactWriter | None, purpose: str, upload_id: str) -> Upload:
        if writer is None or writer.user is None or writer.project is None:
            raise ArtifactRefused('An uploaded file is taken only for the person who uploaded it, on their project.')
        try:
            [upload] = UploadAttach(self._bucket).take(
                user=writer.user, purpose=purpose, owner_id=str(writer.project.pk), upload_ids=[str(upload_id)]
            )
        except UploadRefused as exc:
            raise ArtifactRefused(str(exc)) from exc
        return upload
