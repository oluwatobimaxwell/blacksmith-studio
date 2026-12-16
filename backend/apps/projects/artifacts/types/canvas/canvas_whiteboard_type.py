"""`CanvasWhiteboardType` — a whiteboard in our own format: the editor's board as it is, or the agent's edits, checked,
then placed and built into the board by the renderer. Drawn by the renderer for the agent to look at."""

from __future__ import annotations

import json
from typing import TYPE_CHECKING, Any, ClassVar

from apps.projects.artifacts.artifact_content import ArtifactContent
from apps.projects.artifacts.artifact_type import ArtifactType
from apps.projects.artifacts.artifact_writer import ArtifactWriter
from apps.projects.artifacts.exceptions import ArtifactRefused
from apps.projects.artifacts.types.canvas.canvas_agent_activity import CanvasAgentActivity
from apps.projects.artifacts.types.canvas.canvas_board import CanvasBoard
from apps.projects.artifacts.types.canvas.canvas_edits import CanvasEdits
from apps.projects.artifacts.types.canvas.board_comment_rules import BoardCommentRules
from apps.projects.artifacts.types.canvas.whiteboard_images import WhiteboardImages
from apps.projects.models.enums.content_origin import ContentOrigin
from apps.projects.models.enums.document_format import DocumentFormat
from utils.renderer import Renderer

if TYPE_CHECKING:
    from apps.projects.models import ProjectDocument

__all__ = ['CanvasWhiteboardType']


class CanvasWhiteboardType(ArtifactType):
    """The editor saves its board, `{"board": {"elements", "order"}}`; the agent sends edits, `{"edits": {"add",
    "change", "remove", "order"}}`. A board is kept whole in the row, with `images`, the bucket keys of the pictures it
    shows by their upload."""

    format: ClassVar[str] = DocumentFormat.WHITEBOARD
    comments: ClassVar[BoardCommentRules] = BoardCommentRules()
    MAX_BYTES: ClassVar[int] = 2 * 1024 * 1024

    def editor_name(self, doc: ProjectDocument) -> str:
        return 'canvas'

    def write(
        self,
        *,
        content: dict[str, Any] | None,
        body: str | None,
        current: ProjectDocument | None,
        writer: ArtifactWriter | None = None,
    ) -> ArtifactContent:
        if content is None:
            if body is not None:
                raise ArtifactRefused("A whiteboard's text is read from its elements: send its board.")
            return self.kept(current)
        if len(json.dumps(content)) > self.MAX_BYTES:
            raise ArtifactRefused('A whiteboard is at most 2 MB. Split it into two boards.')
        if set(content) == {'edits'}:
            return self._edited(content['edits'], current)
        if set(content) == {'board'}:
            return self._kept_board(CanvasBoard(content['board']), ContentOrigin.NATIVE, current, writer)
        raise ArtifactRefused(
            'A whiteboard is its board, {"board": {...}}; or edits, {"edits": {"add", "change", "remove", "order"}}.'
        )

    def content_files(self, doc: ProjectDocument) -> dict[str, str]:
        return WhiteboardImages().links(doc)

    def for_agent(self, doc: ProjectDocument) -> str:
        return self._board(doc.content).for_agent()

    def picture(self, doc: ProjectDocument) -> bytes | None:
        board = self._board(doc.content).content()
        answer = Renderer().run('canvas.render', {'board': board, 'files': self.content_files(doc)})
        return Renderer.data_url_bytes((answer or {}).get('png'))

    def _edited(self, batch: Any, current: ProjectDocument | None) -> ArtifactContent:
        board = self._board(current.content if current is not None else None)
        edits = CanvasEdits(board).checked(batch)
        renderer = Renderer()
        if not renderer.is_set_up:
            raise ArtifactRefused('Whiteboards cannot be drawn on this server: it has no renderer set up.')
        if current is not None:
            CanvasAgentActivity.working(current)
        answer = renderer.run('canvas.build', {'board': board.content(), 'edits': [edits]}, seconds=30)
        if not isinstance((answer or {}).get('board'), dict):
            raise ArtifactRefused('The board could not be built just now. Try again in a minute.')
        built = CanvasBoard(answer['board'])
        if current is not None:
            touched = CanvasEdits.touched(edits)
            CanvasAgentActivity.working(current, built.area_of(touched) or board.area_of(touched))
        return self._kept_board(built, ContentOrigin.AGENT, current, None)

    @staticmethod
    def _kept_board(
        board: CanvasBoard, origin: str, current: ProjectDocument | None, writer: ArtifactWriter | None
    ) -> ArtifactContent:
        """A board kept with the pictures it shows: those it had, and those the writer has just uploaded."""
        images = WhiteboardImages().kept(board.picture_uploads(), current=current, writer=writer)
        content = {'board': board.content(), **({'images': images} if images else {})}
        return ArtifactContent(body=board.text(), origin=origin, content=content)

    @staticmethod
    def _board(content: dict[str, Any] | None) -> CanvasBoard:
        """The board a document keeps; an empty one for a new document."""
        if not content or 'board' not in content:
            return CanvasBoard.empty()
        return CanvasBoard(content['board'])
