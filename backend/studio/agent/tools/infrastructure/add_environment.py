"""`add_environment` — an environment added to the project once the developer confirms."""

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

__all__ = ['AddEnvironmentTool']


class AddEnvironmentTool(WaitingTool):
    name: ClassVar[str] = 'add_environment'
    description: ClassVar[str] = (
        "Add an environment to the project, only when the developer asks for one or agrees to one you suggested. Its "
        'name is unique in the project. Its type says what it is for: production, what users use; staging, a copy of '
        'production to try changes on; feature, where each branch is deployed on its own to review it; other, anything '
        'else, such as a demo. It deploys nowhere until the developer picks its servers in Infrastructures: say so. '
        'It is shown to the developer as a card to confirm, and made only when they do: it waits for their answer and says what came of it.'
    )
    effect = Effect.WRITE
    permissions = [Permissions.MANAGE_ENVIRONMENT]

    class Arguments(ProposalArguments):
        name: str = Field(description='Its name, such as `Production`.')
        kind: EnvironmentKind

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        return ChangeProposal.propose(ctx, [{'kind': 'add_environment', 'name': args.name, 'type': args.kind, 'new_name': None}], why=args.why)
