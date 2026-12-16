"""`write_page` — a page, saved at once: a new one, or one named by its id. The HTML comes in the call, and is written
to storage from the server, or is already in storage, put there from the sandbox with `page_upload`."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.projects.models import DocumentFormat, DocumentKind
from apps.projects.services import AgentDocuments

from studio.agent.tools.base import Effect, StudioContext, StudioTool, ToolArguments, ToolResult, checked

__all__ = ['WritePageTool']


class WritePageTool(StudioTool):
    name: ClassVar[str] = 'write_page'
    description: ClassVar[str] = (
        "Makes or changes one of the project's pages: one complete HTML document, shown in a sandboxed frame cut off "
        'from the app, for what a written doc does not fit (a mock-up, a diagram, a small tool). Name a page by its id from '
        '`documents`, or the one the person added to the chat, to change it; with no id, a new page is added. Either is '
        'saved at once where people read it. Give the HTML whole each time, as '
        '`html`; or, working in a sandbox, put the file in storage with `page_upload` and give its `upload_id`.'
    )
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        document_id: str = Field(default='', description='The page to change, by its id; left out for a new page.')
        title: str | None = Field(default=None, description='Literal: say what the page is. Needed for a new page.')
        summary: str | None = Field(default=None, description='One line for its card, at most 280 characters.')
        html: str | None = Field(
            default=None, description='The whole page, one HTML document with its CSS and script inline.'
        )
        upload_id: str | None = Field(
            default=None, description='In place of `html`: the upload `page_upload` gave, once the file is put there.'
        )
        kind: DocumentKind | None = Field(
            default=None, description='For a new page: the set doc slot it fills, else `other`.'
        )

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        parts = args.model_dump(mode='json', exclude_unset=True, exclude={'document_id', 'kind', 'upload_id'})
        if not parts and args.upload_id is None:
            return ToolResult.refused('bad_arguments', 'Give the title, the summary, the HTML or its upload.')
        if args.html is not None and args.upload_id is not None:
            return ToolResult.refused('bad_arguments', 'Give the HTML or its upload, not both.')
        docs = AgentDocuments(ctx.project, ctx.agent_slug, ctx.session, user=ctx.user)
        content = {'upload_id': args.upload_id} if args.upload_id is not None else None
        content = {'html': args.html} if args.html is not None else content
        if args.document_id:
            return ToolResult.said(
                *docs.update(args.document_id, title=args.title, summary=args.summary, content=content)
            )
        return ToolResult.said(
            *docs.add(
                title=args.title or '',
                summary=args.summary or '',
                kind=args.kind or '',
                format=DocumentFormat.PAGE,
                content=content,
            )
        )
