"""`references` — every reference an environment's variables can use."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base import Permissions, StudioContext, Surface, ToolResult, checked
from studio.agent.tools.infrastructure.support import EnvironmentArguments, EnvironmentTool

__all__ = ['ReferencesTool']


class ReferencesTool(EnvironmentTool):
    name: ClassVar[str] = 'references'
    description: ClassVar[str] = (
        "Read every reference an environment's variables can use, such as `{env.configs.services.api.url}`, with what "
        "each gives there now or why it cannot be used. For a feature environment, `<branch>` stands for the part each "
        "branch gets. Read it before writing a value that holds an address, host or port."
    )
    surfaces = frozenset({Surface.CODE})
    permissions = [Permissions.MANAGE_ENVIRONMENT]
    Arguments = EnvironmentArguments

    @checked
    def act(self, ctx: StudioContext, args: EnvironmentArguments, found: ToolResult) -> ToolResult:
        from apps.deployments.services import AgentReferences

        return ToolResult.said(AgentReferences(found.data['environment']).listing())
