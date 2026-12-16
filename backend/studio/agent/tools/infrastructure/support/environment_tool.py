"""`EnvironmentTool` — a tool acting on one of the project's environments in Infrastructures."""

from __future__ import annotations

from abc import abstractmethod

from studio.agent.tools.base import StudioContext, StudioTool, ToolResult, checked
from studio.agent.tools.infrastructure.support.environment_arguments import EnvironmentArguments

__all__ = ['EnvironmentTool']


class EnvironmentTool(StudioTool):
    """Each acts on the environment its call names, else the one the developer is looking at, else staging; one named
    that the project does not have is answered with the ones it has. Found as `environment`."""

    @abstractmethod
    @checked
    def act(self, ctx: StudioContext, args: EnvironmentArguments, found: ToolResult) -> ToolResult:
        from apps.deployments.errors import DeployRefused
        from apps.deployments.services import AgentEnvironment
        from apps.sprints.services.page_views import PageViews

        viewed = '' if args.environment else PageViews.environment(ctx.latest_view)
        try:
            environment = AgentEnvironment(ctx.project).pick(args.environment, viewed)
        except DeployRefused as refused:
            return ToolResult.said(str(refused), 404)
        return ToolResult.ok(environment=environment)
