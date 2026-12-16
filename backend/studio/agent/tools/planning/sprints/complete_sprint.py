"""`complete_sprint` — transition `active → completed`.

Returns the open tasks, to offer carry-over.
"""

from typing import ClassVar

from apps.sprints.services import SprintService, SprintTransitionError

from studio.agent.tools.base import (
    Effect,
    Permissions,
    StudioContext,
    StudioTool,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.planning.support import AuditActor, SprintLookup, SprintPayload, TaskPayload

__all__ = ['CompleteSprintTool']


class CompleteSprintTool(StudioTool):
    """Completes the active sprint."""

    name: ClassVar[str] = 'complete_sprint'
    description: ClassVar[str] = (
        'Transition the active sprint to completed. Returns the open '
        'tasks (anything not `done`) so you can offer to carry them '
        'over via `carry_over_tasks`.'
    )

    class Arguments(ToolArguments):
        sprint_id: str
    effect = Effect.WRITE
    permissions = [Permissions.MANAGE_SPRINTS]

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        sprint = SprintLookup.sprint_for(ctx, args.sprint_id)
        if sprint is None:
            return ToolResult.refused('sprint_not_found', 'No sprint with that id.')
        try:
            updated, open_tasks = SprintService().complete_sprint(
                actor=AuditActor.of(ctx), sprint=sprint,
            )
        except SprintTransitionError as exc:
            return ToolResult.refused('invalid_transition', str(exc))
        return ToolResult.ok(
            sprint=SprintPayload.of(updated),
            open_tasks=[TaskPayload.of(t) for t in open_tasks],
        )
