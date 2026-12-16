"""`suggest_change` — the agent suggests a change to the text a comment is about, for the person to accept or reject."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.projects.artifacts.comments import AgentThreads

from studio.agent.tools.base import Effect, StudioContext, StudioTool, ToolArguments, ToolResult, checked

__all__ = ['SuggestChangeTool']


class SuggestChangeTool(StudioTool):
    name: ClassVar[str] = 'suggest_change'
    description: ClassVar[str] = (
        'Suggests a change to the text a comment is about, shown in the artifact for the person to accept or reject. '
        'Use it, not `update_document`, when a comment asks for a change. `find` is words from the quoted text, '
        '`replace` what takes their place (empty to remove them). `reply` says in one line what you changed.'
    )
    effect = Effect.WRITE

    class Arguments(ToolArguments):
        comment_id: str = Field(description='The comment thread, by the id the message gives.')
        find: str = Field(description='The exact words to change, from the quoted text.')
        replace: str = Field(description='What takes their place; empty removes them.')
        reply: str = Field(default='', description='One line on what you changed, posted in the thread.')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        change = {'find': args.find, 'replace': args.replace}
        return ToolResult.said(*AgentThreads(ctx.project, ctx.agent_slug).suggest(args.comment_id, change, args.reply))
