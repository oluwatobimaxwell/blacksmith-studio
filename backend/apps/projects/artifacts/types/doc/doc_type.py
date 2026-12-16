"""`DocType` — written words: BlockNote blocks from the editor, or markdown from anyone else."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any, ClassVar

from apps.projects.artifacts.artifact_content import ArtifactContent
from apps.projects.artifacts.artifact_writer import ArtifactWriter
from apps.projects.artifacts.exceptions import ArtifactRefused
from apps.projects.artifacts.artifact_type import ArtifactType
from apps.projects.artifacts.types.doc.doc_comment_rules import DocCommentRules
from apps.projects.models.enums.content_origin import ContentOrigin
from apps.projects.models.enums.document_format import DocumentFormat

if TYPE_CHECKING:
    from apps.projects.models import ProjectDocument

__all__ = ['DocType']


class DocType(ArtifactType):
    """The editor saves its blocks with their markdown beside them. Markdown alone, from the agent or an older editor,
    becomes the source: the blocks go, and the editor builds them again from the markdown when it opens."""

    format: ClassVar[str] = DocumentFormat.DOC
    is_team_only: ClassVar[bool] = False
    comments: ClassVar[DocCommentRules] = DocCommentRules()

    def write(
        self,
        *,
        content: dict[str, Any] | None,
        body: str | None,
        current: 'ProjectDocument | None',
        writer: ArtifactWriter | None = None,
    ) -> ArtifactContent:
        if content is None and body is None:
            return self.kept(current)
        if content:
            return self._blocks(content, body)
        markdown = body if body is not None else self.kept(current).body
        return ArtifactContent(body=markdown, origin=ContentOrigin.AGENT)

    @staticmethod
    def _blocks(content: dict[str, Any], body: str | None) -> ArtifactContent:
        if set(content) != {'blocks'} or not isinstance(content['blocks'], list):
            raise ArtifactRefused('A doc\'s content is its blocks: {"blocks": [...]}.')
        if body is None:
            raise ArtifactRefused("Send the doc's markdown with its blocks, for search and the agents to read.")
        return ArtifactContent(body=body, origin=ContentOrigin.NATIVE, content={'blocks': content['blocks']})
