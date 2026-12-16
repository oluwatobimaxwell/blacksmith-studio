"""`reply_to_comment` — the agent answers a comment on an artifact, in its thread."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.projects.artifacts.comments import AgentThreads

from studio.agent.tools.base import Effect, StudioContext, StudioTool, ToolArguments, ToolResult, checked

__all__ = ['ReplyToCommentTool']


class ReplyToCommentTool(StudioTool):
    name: ClassVar[str] = 'reply_to_comment'
    description: ClassVar[str] = (
        'Answers a comment on an artifact, in its thread, where the person reads it. Use it for every comment you are '
        'asked in, by the comment id the message gives. To change the text, use `suggest_change` instead.'
    )
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        comment_id: str = Field(description='The comment thread, by the id the message gives.')
        body: str = Field(description='Your answer, short and plain.')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        return ToolResult.said(*AgentThreads(ctx.project, ctx.agent_slug).reply(args.comment_id, args.body))
