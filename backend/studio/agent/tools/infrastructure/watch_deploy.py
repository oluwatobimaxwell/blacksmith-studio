"""`watch_deploy` — a deploy of the project waited on until it ends."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import (
    Permissions,
    StudioContext,
    ToolArguments,
    ToolResult,
    checked,
)
from studio.agent.tools.infrastructure.support import InfrastructureWaits, WaitingTool

__all__ = ['WatchDeployTool']


class WatchDeployTool(WaitingTool):
    name: ClassVar[str] = 'watch_deploy'
    description: ClassVar[str] = (
        'Wait for a deploy of this project to end, by its id from `deployments`, and say how it went: live and where, '
        'or where it failed, why, and its last log lines.'
    )
    permissions = [Permissions.VIEW_ENVIRONMENT]

    class Arguments(ToolArguments):
        deployment_id: str

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        return InfrastructureWaits.watched_deploy(ctx, args.deployment_id)
