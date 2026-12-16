"""`variables` — an environment's variables, a secret's value never."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import Permissions, StudioContext, Surface, ToolResult, checked
from studio.agent.tools.infrastructure.support import EnvironmentArguments, EnvironmentTool

__all__ = ['VariablesTool']


class VariablesTool(EnvironmentTool):
    name: ClassVar[str] = 'variables'
    description: ClassVar[str] = (
        "Read an environment's variables by name, its own and the ones shared with every environment, each one's "
        'value as written unless it is a secret, and for one with a reference what it gives there or why it cannot be '
        'resolved. Every service it deploys receives them.'
    )
    surfaces = frozenset({Surface.CODE})
    permissions = [Permissions.MANAGE_ENVIRONMENT]
    Arguments = EnvironmentArguments

    @checked
    def act(self, ctx: StudioContext, args: EnvironmentArguments, found: ToolResult) -> ToolResult:
        from apps.deployments.services import AgentVariables

        return ToolResult.said(AgentVariables(found.data['environment'], ctx.user).listing())
