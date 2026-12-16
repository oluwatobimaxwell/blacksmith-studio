"""`DocumentUploads` — files already in the bucket, kept as a project's docs."""

from __future__ import annotations

from pathlib import PurePath
from typing import TYPE_CHECKING, Any, Sequence

from django.db import transaction

from apps.projects.models import DocumentFormat, DocumentKind, ProjectDocument

if TYPE_CHECKING:
    from apps.projects.models import Project

__all__ = ['DocumentUploads']


class DocumentUploads:
    """Each file becomes a reference doc of its own, titled by its name and kept as it is; and an uploaded doc's file
    can be swapped for another. Raises `UploadRefused` when a file is refused, and then changes nothing."""

    TITLE_MAX = 200

    def add(self, *, user: Any, project: 'Project', upload_ids: Sequence[Any]) -> list[ProjectDocument]:
        from apps.uploads.enums import UploadPurpose
        from apps.uploads.services import UploadAttach

        with transaction.atomic():
            uploads = UploadAttach().take(
                user=user, purpose=UploadPurpose.PROJECT_DOC, owner_id=str(project.pk),
                upload_ids=[str(each) for each in upload_ids],
            )
            docs = [
                ProjectDocument.objects.create(
                    project=project, kind=DocumentKind.REFERENCE, format=DocumentFormat.FILE, title=self._title(upload.name),
                    file=upload.key, original_name=upload.name, content_type=upload.content_type, size=upload.size,
                    created_by_user=user,
                )
                for upload in uploads
            ]
            for doc in docs:
                doc.mark_read(user)
            return docs

    def replace(self, *, user: Any, document: ProjectDocument, upload_id: Any) -> ProjectDocument:
        """The doc keeps its place and its history; its file is the new one. A title still the old file's name follows
        the new name; one somebody chose stays."""
        from apps.uploads.enums import UploadPurpose
        from apps.uploads.services import UploadAttach

        with transaction.atomic():
            [upload] = UploadAttach().take(
                user=user, purpose=UploadPurpose.PROJECT_DOC, owner_id=str(document.project_id), upload_ids=[str(upload_id)],
            )
            if document.title == self._title(document.original_name):
                document.title = self._title(upload.name)
            document.file = upload.key
            document.original_name = upload.name
            document.content_type = upload.content_type
            document.size = upload.size
            document.save(update_fields=['title', 'file', 'original_name', 'content_type', 'size', 'updated_at'])
            document.mark_read(user)
        return document

    @classmethod
    def _title(cls, name: str) -> str:
        return (PurePath(name).stem or name)[: cls.TITLE_MAX]
