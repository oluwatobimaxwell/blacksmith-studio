"""`BoardWrite` — a whiteboard written by the agent: a new one from its elements, or one named by its id changed, with
its title and summary. The whiteboard tools share it, each with the edits its format takes."""

from __future__ import annotations

from typing import Any

from apps.projects.models import DocumentFormat
from apps.projects.services import AgentDocuments
from studio.agent.tools.base import StudioContext, ToolResult

__all__ = ['BoardWrite']


class BoardWrite:
    @staticmethod
    def saved(ctx: StudioContext, args: Any, edit_keys: set[str]) -> ToolResult:
        parts = args.model_dump(mode='json', exclude_unset=True, include={'title', 'summary'})
        edits = args.model_dump(mode='json', by_alias=True, exclude_none=True, exclude_defaults=True, include=edit_keys)
        if not parts and not edits:
            return ToolResult.refused(
                'bad_arguments', 'Give the title, the summary or elements to add, change, remove or reorder.'
            )
        docs = AgentDocuments(ctx.project, ctx.agent_slug, ctx.session, user=ctx.user)
        content = {'edits': edits} if edits else None
        if args.document_id:
            return ToolResult.said(
                *docs.update(args.document_id, title=args.title, summary=args.summary, content=content)
            )
        if content is None:
            return ToolResult.refused('bad_arguments', 'A new board needs elements to `add`.')
        return ToolResult.said(
            *docs.add(
                title=args.title or '',
                summary=args.summary or '',
                kind=args.kind or '',
                format=DocumentFormat.WHITEBOARD,
                content=content,
            )
        )
