"""`archive_sprint` — soft-shelve any sprint."""

from typing import ClassVar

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
from studio.agent.tools.planning.support import AuditActor, SprintLookup, SprintPayload

__all__ = ['ArchiveSprintTool']


class ArchiveSprintTool(StudioTool):
    """Archives a sprint."""

    name: ClassVar[str] = 'archive_sprint'
    description: ClassVar[str] = (
        'Archive a sprint (any status). Reversible via `reopen_sprint`. '
        'Use this rather than hard-deleting — the audit history is '
        'kept and the row stays readable.'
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
        updated = SprintService().archive_sprint(
            actor=AuditActor.of(ctx), sprint=sprint,
        )
        return ToolResult.ok(sprint=SprintPayload.of(updated))
