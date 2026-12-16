"""`reopen_sprint` — undo an archive.

Routes back to `active` if the sprint had been started; otherwise
back to `planned`. Surfaces conflict if another sprint is already
active when resuming an in-flight one.
"""

from typing import ClassVar

from apps.sprints.services import (
    SprintService,
    SprintTransitionError,
)

from studio.agent.tools.base import (
    Effect,
    Permissions,
    StudioContext,
    StudioTool,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.planning.support import AuditActor, SprintLookup, SprintPayload

__all__ = ['ReopenSprintTool']


class ReopenSprintTool(StudioTool):
    """Brings an archived sprint back."""

    name: ClassVar[str] = 'reopen_sprint'
    description: ClassVar[str] = (
        'Pull an archived sprint back. Goes to `active` if it had '
        'been started before being shelved, otherwise to `planned`. '
        'Rejects with `another_sprint_active` if resuming would '
        'conflict with the project\'s current sprint.'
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
            updated = SprintService().reopen_sprint(
                actor=AuditActor.of(ctx), sprint=sprint,
            )
        except SprintTransitionError as exc:
            return ToolResult.refused('invalid_transition', str(exc))
        return ToolResult.ok(sprint=SprintPayload.of(updated))
