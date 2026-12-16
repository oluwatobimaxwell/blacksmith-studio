"""`read_sprints` — list the project's sprints, optionally filtered
by status. The agent uses this when it needs the current sprint
landscape ("what's planned, what's running, what's done") to ground
its response.
"""

from typing import ClassVar, Literal

from pydantic import Field

from apps.sprints.models import Sprint, SprintStatus

from studio.agent.tools.base import StudioContext, StudioTool, ToolArguments, ToolResult, checked
from studio.agent.tools.planning.support import SprintPayload

__all__ = ['ReadSprintsTool']

#: The statuses a sprint can be listed by: a draft is still being planned in the studio, nobody's sprint yet.
_LISTED = tuple(status for status in SprintStatus.values if status != SprintStatus.DRAFT)


class ReadSprintsTool(StudioTool):
    """Lists the project's sprints."""

    name: ClassVar[str] = 'read_sprints'
    description: ClassVar[str] = (
        "List the project's sprints with summary task counts. Pass "
        "`status` to narrow to one bucket (planned / active / "
        "completed / archived); leave it blank to see all. Newest "
        "sprints come back first."
    )

    class Arguments(ToolArguments):
        status: Literal[_LISTED] | None = Field(default=None, description='Optional status filter.')
        limit: int = Field(default=20, ge=1, le=50, description='Cap on number of sprints returned.')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        # A draft is still being planned in the studio; it is nobody's sprint yet.
        qs = Sprint.objects.filter(project=ctx.project).committed().order_by(
            '-start_date', '-number',
        )
        if args.status:
            qs = qs.filter(status=args.status)
        return ToolResult.ok(sprints=[SprintPayload.of(sprint) for sprint in qs[:args.limit]])
