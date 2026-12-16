"""`write_document` — a new doc for the project, saved at once on its Docs page."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.projects.models import DocumentKind
from apps.projects.services import AgentDocuments

from studio.agent.tools.base import (
    Effect,
    StudioContext,
    StudioTool,
    ToolArguments,
    ToolResult,
    checked,
)

__all__ = ['WriteDocumentTool']


class WriteDocumentTool(StudioTool):
    name: ClassVar[str] = 'write_document'
    description: ClassVar[str] = (
        "Adds a new doc to the project's Docs page, where people and AI teammates read it. Give the whole body, in "
        'markdown with `##` sections. Write only what the code, the docs or the people say. A set kind the project '
        'already has a doc of is refused with its id: change that one with `update_document`.'
    )
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        title: str = Field(description='Specific, such as "Atlas: goals", not "Goals".')
        body: str = Field(description='The whole doc, in markdown.')
        summary: str = Field(default='', description='One line for its card on the Docs page, at most 280 characters.')
        kind: DocumentKind | None = Field(
            default=None,
            description="One of the project's set docs it has none of yet, else `other` (the default), which a project "
            'can have any number of.',
        )

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        docs = AgentDocuments(ctx.project, ctx.agent_slug, ctx.session)
        return ToolResult.said(*docs.add(title=args.title, body=args.body, summary=args.summary, kind=args.kind or ''))
