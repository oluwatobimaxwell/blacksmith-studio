"""`deploy_log` — what the server printed while it built and started one deploy."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import Permissions, StudioContext, StudioTool, ToolResult, checked
from studio.agent.tools.infrastructure.support import LogArguments

__all__ = ['DeployLogTool']


class DeployLogTool(StudioTool):
    name: ClassVar[str] = 'deploy_log'
    description: ClassVar[str] = (
        "Read what the server printed while it built and started one deploy: its last lines, times cut to the second "
        'and a line printed again and again said once with how many times. Take the id from `deployments`. Narrow it '
        'with `errors_only` or `search`, and ask for more or fewer than 300 lines with `lines`.'
    )
    permissions = [Permissions.VIEW_ENVIRONMENT]

    class Arguments(LogArguments):
        deployment_id: str

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.deployments.services import DeployReadout

        return ToolResult.said(*DeployReadout(ctx.project).deploy_log(args.deployment_id, args.digest()))
