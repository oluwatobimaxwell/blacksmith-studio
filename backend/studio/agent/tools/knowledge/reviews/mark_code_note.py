"""`mark_code_note` — a review comment moved on."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import Effect, StudioContext, ToolResult, checked
from studio.agent.tools.knowledge.support import CodeNoteTool

__all__ = ['MarkCodeNoteTool']


class MarkCodeNoteTool(CodeNoteTool):
    name: ClassVar[str] = 'mark_code_note'
    description: ClassVar[str] = (
        'Move a review comment on: `addressed` once the fix for it is pushed, for the reviewer to confirm, or '
        '`resolved` when nothing needs changing for it.'
    )
    effect = Effect.WRITE
    Arguments = CodeNoteTool.MarkArguments

    @checked
    def act(self, ctx: StudioContext, args: CodeNoteTool.MarkArguments, found: ToolResult) -> ToolResult:
        return self.mark(ctx, args)
