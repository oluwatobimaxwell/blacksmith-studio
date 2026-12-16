"""`change_environment` — one of the project's environments renamed or retyped once the developer confirms; never removed."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.deployments.enums import EnvironmentKind

from studio.agent.tools.base import (
    Effect,
    Permissions,
    StudioContext,
    ToolResult,
    checked,
)
from studio.agent.tools.infrastructure.support import ChangeProposal, ProposalArguments, WaitingTool

__all__ = ['ChangeEnvironmentTool']


class ChangeEnvironmentTool(WaitingTool):
    name: ClassVar[str] = 'change_environment'
    description: ClassVar[str] = (
        "Rename one of the project's environments, or give it another type, when the developer asks. Where it deploys "
        'and what it overrides stay. You never remove one: if they want one gone, tell them it is done in its Danger '
        'zone in Infrastructures. It is shown to the developer as a card to confirm, and made only when they do: it waits for their answer and says what came of it.'
    )
    effect = Effect.WRITE
    permissions = [Permissions.MANAGE_ENVIRONMENT]

    class Arguments(ProposalArguments):
        name: str = Field(description='Its name now.')
        new_name: str | None = Field(default=None, description='Its new name, if it is renamed.')
        kind: EnvironmentKind | None = Field(default=None, description='Its new type, if it changes.')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        return ChangeProposal.propose(ctx, [{'kind': 'change_environment', 'name': args.name, 'type': args.kind, 'new_name': args.new_name}], why=args.why)
