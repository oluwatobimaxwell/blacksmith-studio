"""`documents` — the project's docs, each by its id, kind, title and summary."""

from __future__ import annotations

from typing import ClassVar

from apps.projects.services import AgentDocuments

from studio.agent.tools.base import StudioContext, StudioTool, ToolArguments, ToolResult, checked

__all__ = ['ListDocumentsTool']


class ListDocumentsTool(StudioTool):
    name: ClassVar[str] = 'documents'
    description: ClassVar[str] = "The project's docs: each by its id, kind, title and summary, the newest change first."

    @checked
    def act(self, ctx: StudioContext, args: ToolArguments, found: ToolResult) -> ToolResult:
        docs = AgentDocuments(ctx.project, ctx.agent_slug)
        return ToolResult.said(docs.listing(), 200)
