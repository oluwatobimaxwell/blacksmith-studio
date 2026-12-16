"""`write_sprint` — a new sprint on the board, because a colleague asked."""

from typing import ClassVar

from pydantic import Field

from apps.sprints.services import SprintService

from studio.agent.tools.base import (
    Effect,
    Permissions,
    StudioContext,
    StudioTool,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.planning.support import AuditActor, DateInput, SprintPayload

__all__ = ['WriteSprintTool']


class WriteSprintTool(StudioTool):
    """A planned sprint, named and dated as the person asked, with no
    tickets yet. Offered only to people who can direct the agents."""

    name: ClassVar[str] = 'write_sprint'
    description: ClassVar[str] = (
        'Adds a new sprint to this project when the person asks for one: a name, an optional goal, and '
        'its start and end dates. It starts empty and planned; change it with `update_sprint`, add its tickets with '
        '`add_task` or `write_ticket`, and start it with `start_sprint` when they want it running. To have the planners '
        'write the whole sprint from the codebase instead, use the brief (`record_sprint_brief`, then '
        '`finalize_sprint_brief`).'
    )

    class Arguments(ToolArguments):
        name: str = Field(max_length=200)
        goal: str = Field(default='')
        start_date: str = Field(json_schema_extra={'format': 'date'})
        end_date: str = Field(json_schema_extra={'format': 'date'})
    effect = Effect.WRITE
    permissions = [Permissions.MANAGE_SPRINTS]

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        start = DateInput.parse(args.start_date)
        end = DateInput.parse(args.end_date)
        if start is None or end is None:
            return ToolResult.refused('validation_error', 'start_date and end_date must be ISO (YYYY-MM-DD).')
        if end < start:
            return ToolResult.refused('validation_error', 'end_date must be on or after start_date.')
        sprint = SprintService().create_sprint(
            actor=AuditActor.of(ctx),
            project=ctx.project,
            name=args.name,
            goal=args.goal,
            start_date=start,
            end_date=end,
            awaiting_acceptance=False,
        )
        return ToolResult.ok(sprint=SprintPayload.of(sprint))
