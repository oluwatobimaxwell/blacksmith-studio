"""`runtime_logs` — what a deployed environment's running services print."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import Permissions, StudioContext, ToolResult, checked
from studio.agent.tools.infrastructure.support import EnvironmentArguments, EnvironmentTool, LogArguments

__all__ = ['RuntimeLogsTool']


class RuntimeLogsTool(EnvironmentTool):
    name: ClassVar[str] = 'runtime_logs'
    description: ClassVar[str] = (
        "Read what a deployed environment's running services print, newest last, the newest branch's for a feature "
        "environment; one service's alone when `service` is given. It waits a few "
        'seconds for the server to start sending, so one call is enough. Times are cut to the second and a line printed '
        'again and again, such as a health check, is said once with how many times. Narrow it with `errors_only` or '
        '`search`, and ask for more or fewer than 300 lines with `lines`.'
    )
    permissions = [Permissions.VIEW_ENVIRONMENT]

    class Arguments(EnvironmentArguments, LogArguments):
        service: str = ''

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        from apps.deployments.services import DeployReadout

        readout = DeployReadout(ctx.project)
        return ToolResult.said(*readout.runtime_logs(found.data['environment'], args.service, args.digest()))
