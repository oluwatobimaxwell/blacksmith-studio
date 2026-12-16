"""`read_project_notes` — fetch the apprentice's captured notes.

Notes are the running record of things the apprentice flagged while
working on the real codebase — bugs, refactors, tech debt, ideas,
open questions. They're the primary signal source for sprint planning,
so any agent grounding a reply in "what has the user actually noticed"
reads them here. Reads are open to every agent on the project.
"""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.projects.models.note import NoteIntent, NoteState

from studio.agent.tools.base import StudioContext, StudioTool, ToolArguments, ToolResult, checked
from studio.agent.tools.knowledge.support import NotePayload

__all__ = ['ReadProjectNotesTool']


class ReadProjectNotesTool(StudioTool):
    name: ClassVar[str] = 'read_project_notes'
    description: ClassVar[str] = (
        "Return the apprentice's captured notes on the current project "
        '— the running record of bugs, refactors, tech debt, ideas, and '
        'open questions they flagged while working on the real codebase. '
        'Notes are the primary signal for sprint planning; read them to '
        'ground replies in what the user has actually noticed. Optionally '
        'filter by `state` (captured, in_brief, in_task, addressed) or '
        '`intent` (bug, refactor, debt, idea, question). Newest first.'
    )

    class Arguments(ToolArguments):
        state: NoteState | None = None
        intent: NoteIntent | None = None
        limit: int = Field(default=50, ge=1, le=200)

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        notes = ctx.project.notes.select_related('created_by_user', 'task')
        if args.state:
            notes = notes.filter(state=args.state)
        if args.intent:
            notes = notes.filter(intent=args.intent)
        rows = list(notes.order_by('-created_at')[:args.limit])
        return ToolResult.ok(notes=[NotePayload.of(note) for note in rows], count=len(rows))
