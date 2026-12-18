"""`ArtifactType` — one artifact type: the content it takes, and the readable text it keeps beside it."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any, ClassVar

from apps.projects.artifacts.artifact_content import ArtifactContent
from apps.projects.artifacts.artifact_writer import ArtifactWriter
from apps.projects.artifacts.comment_rules import CommentRules
from apps.projects.artifacts.exceptions import ArtifactRefused
from apps.projects.models.enums.content_origin import ContentOrigin

if TYPE_CHECKING:
    from apps.projects.models import ProjectDocument

__all__ = ['ArtifactType']


class ArtifactType:
    format: ClassVar[str]
    #: Whether it is built yet: one that is not keeps its place, its app and its artifacts, but nothing can be done with
    #: it.
    is_built: ClassVar[bool] = True
    #: Whether people and agents make one by writing it; an uploaded file is only ever uploaded.
    is_written: ClassVar[bool] = True
    #: Made only in a team's workspace. The types every app has had (docs, files) are not.
    is_team_only: ClassVar[bool] = True
    #: Where comments on it point and what may be suggested in them; none for a type that takes no comments.
    comments: ClassVar[CommentRules | None] = None

    @property
    def app(self) -> str | None:
        """The built-in app that adds the type (docs/apps-framework.md): `studio.` and its format, as the frontend's
        manifests name it; none for an uploaded file, which is Studio's own."""
        return f'studio.{self.format.replace("_", "-")}'

    def editor_name(self, doc: ProjectDocument) -> str:
        """Which editor the app opens a document in: its format, unless the format has more than one."""
        return self.format

    def write(
        self,
        *,
        content: dict[str, Any] | None,
        body: str | None,
        current: 'ProjectDocument | None',
        writer: ArtifactWriter | None = None,
    ) -> ArtifactContent:
        """What the document keeps after a write. `None` is what was not sent: the document's own stands. `writer` is
        who writes it where, for a type that keeps a file. Raises `ArtifactRefused` for content the type does not
        take."""
        raise NotImplementedError

    def for_agent(self, doc: 'ProjectDocument') -> str:
        """What an agent reads of one: its text, unless its type keeps something truer to read."""
        return doc.body

    def picture(self, doc: 'ProjectDocument') -> bytes | None:
        """The artifact drawn as people see it, as a PNG, for the agent to look at; None for a type not drawn."""
        return None

    def content_files(self, doc: 'ProjectDocument') -> dict[str, str]:
        """Links to the files its content names, by the name it gives them; none for a type whose content names
        none."""
        return {}

    def comment_rules(self) -> CommentRules:
        """Its comment rules. Raises `ArtifactRefused` for a type that takes no comments."""
        if self.comments is None:
            raise ArtifactRefused(f'{self.format.capitalize()} artifacts do not take comments yet.')
        return self.comments

    @staticmethod
    def kept(current: 'ProjectDocument | None') -> ArtifactContent:
        """What the document has now, or nothing for a new one."""
        if current is None:
            return ArtifactContent(body='', origin=ContentOrigin.NATIVE)
        return ArtifactContent(body=current.body, origin=current.content_origin, content=current.content)
