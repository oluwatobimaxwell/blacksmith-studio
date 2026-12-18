"""`FileType` — an uploaded file, kept as it was uploaded. Its content is the file; it has none of its own."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any, ClassVar

from apps.projects.artifacts.artifact_content import ArtifactContent
from apps.projects.artifacts.artifact_writer import ArtifactWriter
from apps.projects.artifacts.exceptions import ArtifactRefused
from apps.projects.artifacts.artifact_type import ArtifactType
from apps.projects.models.enums.content_origin import ContentOrigin
from apps.projects.models.enums.document_format import DocumentFormat

if TYPE_CHECKING:
    from apps.projects.models import ProjectDocument

__all__ = ['FileType']


class FileType(ArtifactType):
    format: ClassVar[str] = DocumentFormat.FILE
    is_team_only: ClassVar[bool] = False
    is_written: ClassVar[bool] = False

    @property
    def app(self) -> str | None:
        return None

    def write(
        self,
        *,
        content: dict[str, Any] | None,
        body: str | None,
        current: 'ProjectDocument | None',
        writer: ArtifactWriter | None = None,
    ) -> ArtifactContent:
        if content:
            raise ArtifactRefused('An uploaded file has no content to write: replace its file instead.')
        kept = self.kept(current)
        return ArtifactContent(body=body if body is not None else kept.body, origin=ContentOrigin.NATIVE)
