"""`remove_variable` — one of an environment's variables removed once the developer confirms; never a secret."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from studio.agent.tools.base import (
    Effect,
    Permissions,
    StudioContext,
    ToolResult,
    checked,
)
from studio.agent.tools.infrastructure.support import (
    ChangeProposal,
    EnvironmentArguments,
    EnvironmentTool,
    ProposalArguments,
    WaitingTool,
)

__all__ = ['RemoveVariableTool']


class RemoveVariableTool(EnvironmentTool, WaitingTool):
    name: ClassVar[str] = 'remove_variable'
    description: ClassVar[str] = (
        "Remove one of an environment's variables that is not a secret. A secret, the developer removes themselves on "
        'the Variables page. It is shown to the developer as a card to confirm, and made only when they do: it waits for their answer and says what came of it.'
    )
    effect = Effect.WRITE
    permissions = [Permissions.MANAGE_ENVIRONMENT]

    class Arguments(EnvironmentArguments, ProposalArguments):
        key: str = Field(description='Its name, such as `LOG_LEVEL`.')
        shared: bool = Field(
            default=False,
            description="True for the variable shared with every environment; false or left out for the environment's own.",
        )

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        change = {'kind': 'remove_variable', 'key': args.key, 'shared': args.shared}
        return ChangeProposal.propose(ctx, [{**change, 'environment': str(found.data['environment'].pk)}], why=args.why)
