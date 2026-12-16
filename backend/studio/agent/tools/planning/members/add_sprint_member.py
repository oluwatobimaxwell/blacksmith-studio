"""`add_sprint_member` — pull a user or agent into a sprint."""

from typing import ClassVar

from pydantic import Field

from apps.sprints.models import SprintMemberRole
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
from studio.agent.tools.planning.support import AuditActor, SprintLookup

__all__ = ['AddSprintMemberTool']


class AddSprintMemberTool(StudioTool):
    """Adds a member to a sprint."""

    name: ClassVar[str] = 'add_sprint_member'
    description: ClassVar[str] = (
        'Add a user (by user_id) or agent (by agent_slug) to a sprint. '
        'Exactly one of `user_id` or `agent_slug` is required. Role '
        'defaults to `contributor`.'
    )

    class Arguments(ToolArguments):
        sprint_id: str
        user_id: str | None = Field(default=None)
        agent_slug: str | None = Field(default=None)
        role: SprintMemberRole = SprintMemberRole.CONTRIBUTOR
    effect = Effect.WRITE
    permissions = [Permissions.MANAGE_SPRINTS]

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        sprint = SprintLookup.sprint_for(ctx, args.sprint_id)
        if sprint is None:
            return ToolResult.refused('sprint_not_found', 'No sprint with that id.')
        user_id = args.user_id
        agent_slug = (args.agent_slug or '').strip()
        if bool(user_id) == bool(agent_slug):
            return ToolResult.refused(
                'validation_error',
                'Provide exactly one of user_id or agent_slug.',
            )
        member = SprintService().add_member(
            actor=AuditActor.of(ctx),
            sprint=sprint,
            user_id=user_id,
            agent_slug=agent_slug,
            role=args.role,
        )
        return ToolResult.ok(member={
            'id': str(member.id),
            'user_id': str(member.user_id) if member.user_id else None,
            'agent_slug': member.agent_slug or None,
            'role': member.role,
        })
