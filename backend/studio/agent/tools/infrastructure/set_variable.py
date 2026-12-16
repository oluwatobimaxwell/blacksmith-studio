"""`set_variable` — one of an environment's variables added or changed once the developer confirms; never a secret."""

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

__all__ = ['SetVariableTool']


class SetVariableTool(EnvironmentTool, WaitingTool):
    name: ClassVar[str] = 'set_variable'
    description: ClassVar[str] = (
        "Add one of an environment's variables, or change its value, as the developer can on its Variables page. The "
        'value may hold references, such as `https://{env.configs.services.api.host}`; one that cannot be resolved '
        'there is refused with why. Never for a secret (a password, token, API key, private key or anything else that '
        'must stay private): tell the developer the name to add and ask them to set it themselves, as a secret, on the '
        'Variables page. A change reaches the services when the environment is deployed again. It is shown to the developer as a card to confirm, and made only when they do: it waits for their answer and says what came of it.'
    )
    effect = Effect.WRITE
    permissions = [Permissions.MANAGE_ENVIRONMENT]

    class Arguments(EnvironmentArguments, ProposalArguments):
        key: str = Field(description='Its name, such as `LOG_LEVEL`.')
        value: str
        shared: bool = Field(
            default=False,
            description="True for the variable shared with every environment; false or left out for the environment's own.",
        )

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        change = {'kind': 'set_variable', 'key': args.key, 'value': args.value, 'shared': args.shared}
        return ChangeProposal.propose(ctx, [{**change, 'environment': str(found.data['environment'].pk)}], why=args.why)
