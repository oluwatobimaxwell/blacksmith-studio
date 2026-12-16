"""`PageType` — one HTML page, for anything the other types don't fit. Its HTML is a file in the bucket; its readable
text is read out of it."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any, ClassVar

from utils.email_text import EmailText

from apps.projects.artifacts.artifact_content import ArtifactContent
from apps.projects.artifacts.artifact_files import ArtifactFiles
from apps.projects.artifacts.artifact_type import ArtifactType
from apps.projects.artifacts.artifact_writer import ArtifactWriter
from apps.projects.artifacts.exceptions import ArtifactRefused
from apps.projects.artifacts.stored_file import StoredFile
from apps.projects.artifacts.types.page.page_comment_rules import PageCommentRules
from apps.projects.models.enums.content_origin import ContentOrigin
from apps.projects.models.enums.document_format import DocumentFormat

if TYPE_CHECKING:
    from apps.projects.models import ProjectDocument

__all__ = ['PageType']


class PageType(ArtifactType):
    """The app and a sandbox put the HTML in the bucket themselves and send its upload, `{"upload_id": "..."}`; an
    agent working on the server sends the HTML, `{"html": "..."}`, and it is written from here. Either way the page
    keeps the file, not its HTML: its content stays empty, and its text is never sent, as it is the HTML's."""

    format: ClassVar[str] = DocumentFormat.PAGE
    FILE_NAME: ClassVar[str] = 'page.html'
    FILE_TYPE: ClassVar[str] = 'text/html'
    comments: ClassVar[PageCommentRules] = PageCommentRules()

    def write(
        self,
        *,
        content: dict[str, Any] | None,
        body: str | None,
        current: 'ProjectDocument | None',
        writer: ArtifactWriter | None = None,
    ) -> ArtifactContent:
        if body is not None:
            raise ArtifactRefused("A page's text is read from its HTML: send only the HTML, or its upload.")
        if content is None:
            return self.kept(current)
        if writer is None or writer.project is None:
            raise ArtifactRefused('A page is saved only on its project.')
        stored = self._stored(content, writer)
        return ArtifactContent(body=EmailText.from_html(stored.text), origin=ContentOrigin.NATIVE, file=stored)

    def for_agent(self, doc: 'ProjectDocument') -> str:
        return f'A page. Its HTML:\n\n```html\n{ArtifactFiles().read(doc.file.name)}\n```'

    def _stored(self, content: dict[str, Any], writer: ArtifactWriter) -> StoredFile:
        files = ArtifactFiles()
        if set(content) == {'upload_id'} and isinstance(content['upload_id'], str):
            return files.take(writer=writer, upload_id=content['upload_id'], content_type=self.FILE_TYPE)
        if set(content) == {'html'} and isinstance(content['html'], str):
            if not writer.is_server:
                raise ArtifactRefused('Put the page in storage and send its upload: {"upload_id": "..."}.')
            return files.store(
                project=writer.project, name=self.FILE_NAME, text=content['html'], content_type=self.FILE_TYPE
            )
        raise ArtifactRefused(
            'A page is its HTML: send the upload it was put in, {"upload_id": "..."}, or the HTML, {"html": "..."}.'
        )
