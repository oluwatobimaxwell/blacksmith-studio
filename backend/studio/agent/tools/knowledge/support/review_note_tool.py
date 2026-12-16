"""`ReviewNoteTool` — reading a kind of review note still open on the work, and moving one on: what the design note
and code note tools share."""

from __future__ import annotations

from abc import abstractmethod
from typing import Any, ClassVar, Literal

from pydantic import Field

from studio.agent.tools.base import (
    Needs,
    StudioContext,
    StudioTool,
    Surface,
    ToolArguments,
    ToolResult,
    checked,
)

__all__ = ['ReviewNoteTool']


class ReviewNoteTool(StudioTool):
    """Each kind gives its service (a `ReviewNotes`), the words for none open, and the tool that reads them."""

    surfaces = frozenset({Surface.CODE})
    needs = (Needs.PROJECT, Needs.SUBJECT)
    #: What the agent reads when none is open.
    NONE_OPEN: ClassVar[str] = ''
    #: The tool that reads this kind of note, named when a ref matches none.
    READ_TOOL: ClassVar[str] = ''

    class MarkArguments(ToolArguments):
        id: str = Field(description="The note's 8-character ref, as the message or the reading tool gives it.")
        state: Literal['addressed', 'resolved']

    @staticmethod
    @abstractmethod
    def service() -> Any:
        """The notes' service."""

    @abstractmethod
    @checked
    def act(self, ctx: StudioContext, args: ToolArguments, found: ToolResult) -> ToolResult:
        return ToolResult.ok()

    def read(self, ctx: StudioContext) -> ToolResult:
        service = self.service()
        said = [service.as_words(note) for note in service.unresolved(ctx.subject)]
        return ToolResult.said('\n\n'.join(said) if said else self.NONE_OPEN)

    def mark(self, ctx: StudioContext, args: MarkArguments) -> ToolResult:
        """A note moved on by the teammate: addressed once its fix is pushed, or resolved."""
        from apps.sprints.services import TaskMutationError

        service = self.service()
        note = service.find(ctx.subject, args.id)
        if note is None:
            return ToolResult.said(
                f'No {service.PLURAL[:-1]} on this {ctx.what} goes by that. Give its 8-character ref from '
                f'`{self.READ_TOOL}`.',
                404,
            )
        try:
            service.move_as_teammate(note, state=args.state)
        except TaskMutationError as exc:
            return ToolResult.said(str(exc), 409)
        return ToolResult.said(f'Marked the {service.NOUN} {note.state}.')
