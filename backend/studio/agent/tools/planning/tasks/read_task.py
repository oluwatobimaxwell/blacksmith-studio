"""`read_task` — fetch a single task with full detail."""

from typing import ClassVar

from studio.agent.tools.base import StudioContext, StudioTool, ToolArguments, ToolResult, checked
from studio.agent.tools.planning.support import SprintLookup, TaskPayload

__all__ = ['ReadTaskTool']


class ReadTaskTool(StudioTool):
    """Reads one task in full."""

    name: ClassVar[str] = 'read_task'
    description: ClassVar[str] = (
        "Fetch one task with title, description, status, assignee, "
        'GitHub linkage, and timestamps.'
    )

    class Arguments(ToolArguments):
        task_id: str

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        task = SprintLookup.task_for(ctx, args.task_id)
        if task is None:
            return ToolResult.refused('task_not_found', 'No task with that id on this project.')
        return ToolResult.ok(task=TaskPayload.of(task))
