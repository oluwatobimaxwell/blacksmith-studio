"""`environments` — the project's environments, as Infrastructures lists them."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import (
    Permissions,
    StudioContext,
    StudioTool,
    ToolArguments,
    ToolResult,
    checked,
)

__all__ = ['EnvironmentsTool']


class EnvironmentsTool(StudioTool):
    name: ClassVar[str] = 'environments'
    description: ClassVar[str] = (
        "Read the project's environments, which the developer makes in Infrastructures: each one's name, type "
        '(production, staging, feature or other), the infrastructure it deploys to and on how many servers, and what it '
        'sets differently from the project. Takes no arguments.'
    )
    permissions = [Permissions.MANAGE_ENVIRONMENT]

    @checked
    def act(self, ctx: StudioContext, args: ToolArguments, found: ToolResult) -> ToolResult:
        from apps.deployments.services import AgentEnvironments

        return ToolResult.said(AgentEnvironments(ctx.project).listing())
