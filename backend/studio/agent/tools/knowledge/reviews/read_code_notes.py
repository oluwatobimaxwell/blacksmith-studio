"""`read_code_notes` — the review comments still open on the change."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import StudioContext, ToolArguments, ToolResult, checked
from studio.agent.tools.knowledge.support import CodeNoteTool

__all__ = ['ReadCodeNotesTool']


class ReadCodeNotesTool(CodeNoteTool):
    name: ClassVar[str] = 'read_code_notes'
    description: ClassVar[str] = (
        "Read the review comments on this change that are not resolved yet: each one's ref, the file and lines it is on "
        'with the lines as they read when it was written, and what to change. Takes no arguments.'
    )

    @checked
    def act(self, ctx: StudioContext, args: ToolArguments, found: ToolResult) -> ToolResult:
        return self.read(ctx)
