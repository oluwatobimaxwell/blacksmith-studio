"""`server_health` — how each of the project's servers stands."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import (
    Permissions,
    StudioContext,
    StudioTool,
    Surface,
    ToolArguments,
    ToolResult,
    checked,
)

__all__ = ['ServerHealthTool']


class ServerHealthTool(StudioTool):
    name: ClassVar[str] = 'server_health'
    description: ClassVar[str] = (
        "Read how each of this project's servers stands, from what its runner last reported: online or not, its runner "
        'version, CPUs, load, disk, memory, whether ports 80 and 443 are open, and containers restarting or stopped, '
        'with each problem said plainly. Reads only.'
    )
    surfaces = frozenset({Surface.CODE})
    permissions = [Permissions.VIEW_ENVIRONMENT]

    @checked
    def act(self, ctx: StudioContext, args: ToolArguments, found: ToolResult) -> ToolResult:
        from apps.deployments.services.agent import ServerHealth, ServerScope

        servers = ServerScope(ctx.project).servers()
        if not servers:
            return ToolResult.said('This project deploys to no server of its workspace yet.')
        return ToolResult.said('\n'.join(ServerHealth(machine, kinds).words() for machine, kinds in servers))
