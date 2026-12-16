"""`propose_changes` — several changes to the project's environments proposed as one card the developer confirms."""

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
from studio.agent.tools.infrastructure.support import ChangeProposal, EnvironmentChange, ProposalArguments, WaitingTool

__all__ = ['ProposeChangesTool']


class ProposeChangesTool(WaitingTool):
    name: ClassVar[str] = 'propose_changes'
    description: ClassVar[str] = (
        "Propose several changes to the project's environments as one card the developer confirms, such as setting up "
        'feature environments: the servers they use, the variables they need, then the first deploy. Nothing is made '
        'until they confirm; then each is made in order, stopping at the first that cannot be, and the answer says what '
        "came of each. Each change is checked for the developer: one they may not make is refused. `use_server` points "
        "feature environments at the servers another environment uses; never production's, which the developer can "
        'only choose themselves in Infrastructures. `build_settings` sets the Compose file and web services feature '
        'environments alone deploy. Never a secret variable: ask the developer to set it.'
    )
    effect = Effect.WRITE
    permissions = [Permissions.VIEW_ENVIRONMENT]

    class Arguments(ProposalArguments):
        title: str = Field(default='', description='What the changes do together, in a few words.')
        changes: list[EnvironmentChange]

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        changes = [change.model_dump(exclude_none=True) for change in args.changes]
        return ChangeProposal.propose(ctx, changes, title=args.title, why=args.why)
