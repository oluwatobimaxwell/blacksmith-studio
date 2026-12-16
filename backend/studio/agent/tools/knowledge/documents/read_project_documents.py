"""`read_project_documents` — fetch the current project's docs.

Returns a list grouped by kind so the model can scan the headers and
decide which document(s) it actually needs to read in detail.
"""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import StudioContext, StudioTool, ToolArguments, ToolResult, checked
from studio.agent.tools.knowledge.support import DocumentPayload

__all__ = ['ReadProjectDocumentsTool']


class ReadProjectDocumentsTool(StudioTool):
    name: ClassVar[str] = 'read_project_documents'
    description: ClassVar[str] = (
        'Return every documentation page on the current project — '
        'executive summary, goals, plan, requirements, features, '
        'milestones, product info, and any freeform notes. Use this '
        'to ground replies in the canonical project narrative before '
        'discussing direction.'
    )

    @checked
    def act(self, ctx: StudioContext, args: ToolArguments, found: ToolResult) -> ToolResult:
        docs = ctx.project.documents.all().order_by('kind', '-updated_at')
        return ToolResult.ok(documents=[DocumentPayload.of(doc) for doc in docs])
