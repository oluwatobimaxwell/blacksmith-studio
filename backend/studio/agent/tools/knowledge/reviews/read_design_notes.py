"""`read_design_notes` — the design notes still open on the work."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import StudioContext, ToolArguments, ToolResult, checked
from studio.agent.tools.knowledge.support import DesignNoteTool

__all__ = ['ReadDesignNotesTool']


class ReadDesignNotesTool(DesignNoteTool):
    name: ClassVar[str] = 'read_design_notes'
    description: ClassVar[str] = (
        "Read the design review's notes on this ticket that are not resolved yet: each one's ref, the page and width "
        'the reviewer saw it at, its picture when it has one, and what to change. Takes no arguments.'
    )

    @checked
    def act(self, ctx: StudioContext, args: ToolArguments, found: ToolResult) -> ToolResult:
        return self.read(ctx)
