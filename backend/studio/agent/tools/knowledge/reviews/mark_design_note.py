"""`mark_design_note` — a design note moved on."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import Effect, StudioContext, ToolResult, checked
from studio.agent.tools.knowledge.support import DesignNoteTool

__all__ = ['MarkDesignNoteTool']


class MarkDesignNoteTool(DesignNoteTool):
    name: ClassVar[str] = 'mark_design_note'
    description: ClassVar[str] = (
        'Move a design note on: `addressed` once the fix for it is pushed, for the reviewer to confirm, or '
        '`resolved` when nothing needs changing for it.'
    )
    effect = Effect.WRITE
    Arguments = DesignNoteTool.MarkArguments

    @checked
    def act(self, ctx: StudioContext, args: DesignNoteTool.MarkArguments, found: ToolResult) -> ToolResult:
        return self.mark(ctx, args)
