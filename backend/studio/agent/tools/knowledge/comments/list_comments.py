"""`list_comments` — the recent comments on a task or another object the comment system knows."""

from __future__ import annotations

from typing import ClassVar
from uuid import UUID

from pydantic import Field

from apps.comments.models import Comment
from apps.comments.subjects import subjects

from studio.agent.tools.base import StudioContext, StudioTool, ToolArguments, ToolResult, checked
from studio.agent.tools.knowledge.support import CommentPayload, CommentSubject

__all__ = ['ListCommentsTool']


class ListCommentsTool(StudioTool):
    name: ClassVar[str] = 'list_comments'
    description: ClassVar[str] = (
        'Read the recent comments on a Blacksmith object (task, and '
        'any other subject registered in the comment system). Reach '
        'for this before posting a comment on that object, when the '
        'user asks what has been said there, or when the user '
        'references a task or subject and you need context you would '
        'not have from this chat alone — so you do not repeat what '
        'is already recorded or contradict a decision already made. '
        'Newest first.'
    )
    #: A comment is found by its object, wherever the chat is.
    needs = ()

    class Arguments(ToolArguments):
        subject_type: str = CommentSubject.type_field(
            'The kind of object whose comments you want. Valid values come from the comment subject registry.',
        )
        subject_id: UUID = Field(description='UUID of the object to read comments from.')
        limit: int = Field(default=20, ge=1, le=100)

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        missing = CommentSubject.missing(args.subject_type, args.subject_id)
        if missing is not None:
            return missing
        rows = (
            Comment.objects
            .filter(
                subject_type=subjects.content_type(args.subject_type),
                subject_id=args.subject_id,
                deleted_at__isnull=True,
            )
            .select_related('author_user')
            .order_by('-created_at')[:args.limit]
        )
        return ToolResult.ok(comments=[CommentPayload.of(comment) for comment in rows], count=len(rows))
