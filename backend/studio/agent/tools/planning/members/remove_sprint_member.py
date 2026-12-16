"""`remove_sprint_member` — drop a member off a sprint."""

from typing import ClassVar

from apps.sprints.models import SprintMember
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
from studio.agent.tools.planning.support import AuditActor

__all__ = ['RemoveSprintMemberTool']


class RemoveSprintMemberTool(StudioTool):
    """Removes a member from a sprint."""

    name: ClassVar[str] = 'remove_sprint_member'
    description: ClassVar[str] = (
        'Remove a member from a sprint by their membership id (you '
        'can read these via `read_sprint`).'
    )

    class Arguments(ToolArguments):
        member_id: str
    effect = Effect.WRITE
    permissions = [Permissions.MANAGE_SPRINTS]

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        member = SprintMember.objects.filter(
            pk=args.member_id, sprint__project=ctx.project,
        ).select_related('sprint').first()
        if member is None:
            return ToolResult.refused('member_not_found', 'No member with that id.')
        SprintService().remove_member(
            actor=AuditActor.of(ctx), member=member,
        )
        return ToolResult.ok(removed=True)
