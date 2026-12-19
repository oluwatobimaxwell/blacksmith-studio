"""`AppToolbox` — the apps whose tools and skills a person's chat in a project has."""

from __future__ import annotations

from typing import Any

from apps.studio_apps.agent_tools.app_chat_tool import AppChatTool
from apps.studio_apps.agent_tools.app_tool_catalog import AppToolCatalog
from apps.studio_apps.agent_tools.app_tool_gateway import AppToolGateway
from apps.studio_apps.models import AppInstallation, ToolCaller
from apps.studio_apps.tokens import AppTokenIssuer

__all__ = ['AppToolbox']


class AppToolbox:
    def gateways(self, *, user: Any, project: Any) -> list[AppToolGateway]:
        """One for each app on for the project with a tool for the agent or a skill, acting for the chat's person."""
        issuer = AppTokenIssuer()
        return [
            AppToolGateway(issuer.caller_for(user=user, project=project, installation=installation))
            for installation in self._installations(project)
        ]

    def chat_tools(self, *, user: Any, project: Any) -> list[AppChatTool]:
        """Every app's tools, and its skill reader, for a plain chat's agent."""
        catalog = AppToolCatalog()
        tools = [
            AppChatTool(gateway, listed)
            for gateway in self.gateways(user=user, project=project)
            for listed in catalog.tools(gateway.caller)
        ]
        return [tool for tool in tools if tool.fits]

    def code_chat_servers(self, *, user: Any, project: Any, tools_url: str) -> list[dict[str, Any]]:
        """Each app as an MCP server for a code chat's sidecar: at its address under the run's tools address, with the
        tools that only read, which may run while the agent plans."""
        catalog = AppToolCatalog()
        return [
            {
                'name': f'app-{gateway.caller.installation.app.agent_name}',
                'title': gateway.caller.installation.app.name,
                'url': f'{tools_url}/apps/{gateway.caller.installation.app.key}/mcp',
                'read_only_tools': [
                    tool['name'] for tool in catalog.tools(gateway.caller) if tool['annotations']['readOnlyHint']
                ],
            }
            for gateway in self.gateways(user=user, project=project)
        ]

    def gateway(self, *, user: Any, project: Any, app_key: str) -> AppToolGateway | None:
        installation = next((each for each in self._installations(project) if each.app.key == app_key), None)
        if installation is None:
            return None
        return AppToolGateway(AppTokenIssuer().caller_for(user=user, project=project, installation=installation))

    @staticmethod
    def _installations(project: Any) -> list[AppInstallation]:
        return [
            installation
            for installation in AppInstallation.objects.on_for(project).select_related('app', 'version')
            if installation.version.declared.tools_for(ToolCaller.AGENT) or installation.version.skills
        ]
