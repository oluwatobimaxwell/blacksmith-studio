"""`update_document` — one of the project's docs changed by its id, only the parts given, saved at once."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.projects.services import AgentDocuments

from studio.agent.tools.base import (
    Effect,
    StudioContext,
    StudioTool,
    ToolArguments,
    ToolResult,
    checked,
)

__all__ = ['UpdateDocumentTool']


class UpdateDocumentTool(StudioTool):
    name: ClassVar[str] = 'update_document'
    description: ClassVar[str] = (
        "Changes one of the project's docs, named by its id from `documents` or the one the person added to the chat: "
        'only the parts you give (title, summary, body), the others kept, saved at once where people read it. Give a '
        'body whole, in markdown with `##` sections. To add a doc, use `write_document`.'
    )
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        document_id: str = Field(description='The doc to change, by its id.')
        title: str | None = Field(default=None, description='Literal: say what the doc is about.')
        summary: str | None = Field(
            default=None, description='One line for its card on the Docs page, at most 280 characters.'
        )
        body: str | None = Field(default=None, description='The whole doc, in markdown. It replaces what was there.')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        parts = args.model_dump(mode='json', exclude_unset=True, exclude={'document_id'})
        if not parts:
            return ToolResult.refused('bad_arguments', 'Give the title, the summary or the body to change.')
        return ToolResult.said(
            *AgentDocuments(ctx.project, ctx.agent_slug, ctx.session).update(args.document_id, **parts)
        )
