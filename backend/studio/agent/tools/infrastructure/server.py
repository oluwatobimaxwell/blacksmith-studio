"""`server` — the server an environment deploys from."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import Permissions, StudioContext, ToolResult, checked
from studio.agent.tools.infrastructure.support import EnvironmentArguments, EnvironmentTool

__all__ = ['ServerTool']


class ServerTool(EnvironmentTool):
    name: ClassVar[str] = 'server'
    description: ClassVar[str] = (
        "Read the server an environment deploys from: whether it is connected, its address, whether the web reaches "
        "it on ports 80 and 443, its load, and the environment's containers on it with their state."
    )
    permissions = [Permissions.VIEW_ENVIRONMENT]
    Arguments = EnvironmentArguments

    @checked
    def act(self, ctx: StudioContext, args: EnvironmentArguments, found: ToolResult) -> ToolResult:
        from apps.deployments.services import DeployReadout

        return ToolResult.said(DeployReadout(ctx.project).server(found.data['environment']))
