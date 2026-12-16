"""`read_sprint` — fetch a single sprint with its full task list.

Used when the agent needs to reason over the contents of a sprint —
not just the headline counts.
"""

from typing import ClassVar

from pydantic import Field

from studio.agent.tools.base import StudioContext, StudioTool, ToolArguments, ToolResult, checked
from studio.agent.tools.planning.support import SprintLookup, SprintPayload

__all__ = ['ReadSprintTool']


class ReadSprintTool(StudioTool):
    """Reads one sprint with its tasks."""

    name: ClassVar[str] = 'read_sprint'
    description: ClassVar[str] = (
        'Fetch a single sprint with its full task list and member '
        'roster. Use the sprint code or id you got from `read_sprints`.'
    )

    class Arguments(ToolArguments):
        sprint_id: str = Field(description='Sprint UUID.')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        sprint = SprintLookup.sprint_for(ctx, args.sprint_id)
        if sprint is None:
            return ToolResult.refused(
                'sprint_not_found',
                'No sprint with that id on this project.',
            )
        return ToolResult.ok(sprint=SprintPayload.of(sprint, include_tasks=True))
