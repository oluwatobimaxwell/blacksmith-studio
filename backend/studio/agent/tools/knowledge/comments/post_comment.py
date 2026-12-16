"""`post_comment` — a durable note on a task or another object, attributed to the agent."""

from __future__ import annotations

from typing import ClassVar
from uuid import UUID

from pydantic import Field

from apps.comments.agent_comments import AgentComments

from studio.agent.tools.base import (
    Effect,
    StudioContext,
    StudioTool,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.knowledge.support import CommentSubject

__all__ = ['PostCommentTool']


class PostCommentTool(StudioTool):
    name: ClassVar[str] = 'post_comment'
    description: ClassVar[str] = (
        'Post a comment on a Blacksmith object (task, and any other '
        'subject registered in the comment system) — a durable note '
        'the user and their teammates can see on that object later. '
        'Reach for this when the user asks you to log something on '
        'a task, when you are capturing a decision or next step tied '
        'to a specific object, or when you want another teammate to '
        'pick it up from where they naturally look (the object\'s own '
        'comment thread) rather than scrolling back through this chat. '
        'Prefer a comment over restating the same thing only in chat '
        'when the context is tied to a specific task or subject. '
        'Attributed to you (the agent); does not trigger another '
        'agent to reply.'
    )
    effect = Effect.WRITE
    #: A comment is found by its object, wherever the chat is.
    needs = ()

    class Arguments(ToolArguments):
        subject_type: str = CommentSubject.type_field(
            'The kind of object to comment on. Valid values come from the comment subject registry.',
        )
        subject_id: UUID = Field(description='UUID of the object to comment on.')
        body: str = Field(min_length=1, max_length=4000, description='The comment text.')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        body = args.body.strip()
        if not body:
            return ToolResult.refused('missing_body', 'body cannot be empty.')
        missing = CommentSubject.missing(args.subject_type, args.subject_id)
        if missing is not None:
            return missing
        if not ctx.agent_slug:
            return ToolResult.refused(
                'no_agent_slug',
                'The current context has no agent slug; cannot attribute the comment to an agent.',
            )
        comment = AgentComments.post(args.subject_type, args.subject_id, agent_slug=ctx.agent_slug, body=body)
        return ToolResult.ok(id=str(comment.id), subject_type=args.subject_type, subject_id=str(args.subject_id))
