"""`deployments` — how an environment deploys, and its newest deploys."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import Permissions, StudioContext, ToolResult, checked
from studio.agent.tools.infrastructure.support import EnvironmentArguments, EnvironmentTool

__all__ = ['DeploymentsTool']


class DeploymentsTool(EnvironmentTool):
    name: ClassVar[str] = 'deployments'
    description: ClassVar[str] = (
        "Read how an environment deploys: its type and branch, the infrastructure and server it deploys to, the "
        'Compose file, the web services and their ports, and its newest deploys with their ids, states and why any '
        'failed.'
    )
    permissions = [Permissions.VIEW_ENVIRONMENT]
    Arguments = EnvironmentArguments

    @checked
    def act(self, ctx: StudioContext, args: EnvironmentArguments, found: ToolResult) -> ToolResult:
        from apps.deployments.services import DeployReadout

        return ToolResult.said(DeployReadout(ctx.project).overview(found.data['environment']))
