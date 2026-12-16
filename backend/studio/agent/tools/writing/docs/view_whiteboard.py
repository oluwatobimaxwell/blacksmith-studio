"""`view_whiteboard` — a picture of one of the project's whiteboards, as people see it, for the agent to check what it
drew and fix what reads badly."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.projects.services import AgentDocuments

from studio.agent.tools.base import StudioContext, StudioTool, ToolArguments, ToolImage, ToolResult, checked

__all__ = ['ViewWhiteboardTool']


class ViewWhiteboardTool(StudioTool):
    name: ClassVar[str] = 'view_whiteboard'
    description: ClassVar[str] = (
        "A picture of one of the project's whiteboards, as people see it, with its elements by id. Look at it after "
        'writing a board: overlapping or crowded parts, arrows hard to follow, words that do not fit. Then fix them '
        'by writing the board again.'
    )

    class Arguments(ToolArguments):
        document_id: str = Field(description='The board, by its id.')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        text, picture, status = AgentDocuments(ctx.project, ctx.agent_slug).seen(args.document_id)
        if picture is None:
            return ToolResult.said(text, status)
        return ToolResult.shown(text, ToolImage.png(picture))
