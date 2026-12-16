"""`read_document` — one of the project's docs, whole."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.projects.services import AgentDocuments

from studio.agent.tools.base import StudioContext, StudioTool, ToolArguments, ToolResult, checked

__all__ = ['ReadDocumentTool']


class ReadDocumentTool(StudioTool):
    name: ClassVar[str] = 'read_document'
    description: ClassVar[str] = "One of the project's docs, its title, kind, summary and whole body, by its id."

    class Arguments(ToolArguments):
        document_id: str = Field(description='The id `documents` gives for it.')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        docs = AgentDocuments(ctx.project, ctx.agent_slug)
        return ToolResult.said(*docs.read(args.document_id))
