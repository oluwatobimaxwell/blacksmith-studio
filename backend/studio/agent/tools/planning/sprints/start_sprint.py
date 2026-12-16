"""`start_sprint` — transition `planned → active`. A project may run
several sprints at once, so starting one never waits on another."""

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

__all__ = ['StartSprintTool']


class StartSprintTool(StudioTool):
    """Starts a planned sprint."""

    name: ClassVar[str] = 'start_sprint'
    description: ClassVar[str] = (
        'Transition a planned sprint to active. Rejects with '
        '`reason: another_sprint_active` (plus the conflicting id) if '
        'the project already has a sprint in flight — complete or '
        'archive that one first.'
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
            updated = SprintService().start_sprint(
                actor=AuditActor.of(ctx), sprint=sprint,
            )
        except SprintTransitionError as exc:
            return ToolResult.refused('invalid_transition', str(exc))
        return ToolResult.ok(sprint=SprintPayload.of(updated))
