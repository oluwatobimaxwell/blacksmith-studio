"""`write_board` — a whiteboard in our own format, saved at once: a new one, or one named by its id. The agent places
boxes on a grid by `row` and `col` and joins them by ids; the board places and builds them."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.projects.models import DocumentKind
from studio.agent.tools.base import Effect, StudioContext, StudioTool, ToolArguments, ToolResult, checked
from studio.agent.tools.writing.support import BoardWrite, CanvasChange, CanvasElement, CanvasOrder

__all__ = ['WriteBoardTool']


class WriteBoardTool(StudioTool):
    name: ClassVar[str] = 'write_board'
    description: ClassVar[str] = (
        "Makes or changes one of the project's whiteboards: a diagram people move and draw on, for a flow, an "
        'architecture, a map of parts. Start a new board with a `text` title (`size` `title`) and a one-line `text` '
        'summary, which go above the diagram. Place each `shape` and `note` on a grid by `row` and `col`: boxes in one '
        'row or column line up, so arrows between them run straight. Put boxes in a `container` with `in`; join two '
        'with an `arrow` `from` one `to` the other, with a short `label`. A `note` with `about` goes beside what it '
        'remarks on: say why, not what. Few words a box, one meaning a colour. `change` or `remove` what is there by '
        'the ids `read_document` lists, so what people drew stays; `order` brings elements to the front or sends them '
        'to the back. With no `document_id`, a new board is added. '
        'Afterwards, look at it with `view_whiteboard` and fix what reads badly.'
    )
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        document_id: str = Field(default='', description='The board to change, by its id; left out for a new board.')
        title: str | None = Field(default=None, description='Literal: say what the board shows. Needed for a new one.')
        summary: str | None = Field(default=None, description='One line for its card, at most 280 characters.')
        add: list[CanvasElement] = Field(default_factory=list, description='Elements to put on the board.')
        change: list[CanvasChange] = Field(default_factory=list, description='Elements on the board to change.')
        remove: list[str] = Field(default_factory=list, description='Ids of elements to take off the board.')
        order: CanvasOrder | None = Field(default=None, description='Elements to draw over or under the rest.')
        kind: DocumentKind | None = Field(
            default=None, description='For a new board: the set doc slot it fills, else `other`.'
        )

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        return BoardWrite.saved(ctx, args, {'add', 'change', 'remove', 'order'})
