"""`AppToolCatalog` — the tools an app gives the agent, as MCP lists them."""

from __future__ import annotations

import logging
from typing import Any, ClassVar

from django.core.cache import cache

from apps.studio_apps.agent_tools.app_mcp_client import AppMcpClient
from apps.studio_apps.agent_tools.app_skill_tool import AppSkillTool
from apps.studio_apps.agent_tools.app_tool_unanswered import AppToolUnanswered
from apps.studio_apps.models import AppBackend, ToolCaller
from apps.studio_apps.tokens import AppCaller

__all__ = ['AppToolCatalog']

logger = logging.getLogger(__name__)


class AppToolCatalog:
    """Those its manifest declares for the agent, described as the manifest says, each with the input schema and
    read-only hint its backend lists; and Studio's skill reader when it has skills. A version's tools never change, so
    its backend's list is kept a while; one that did not answer is asked again next time."""

    KEPT_SECONDS: ClassVar[int] = 10 * 60
    NO_INPUT: ClassVar[dict[str, Any]] = {'type': 'object', 'properties': {}}

    def tools(self, caller: AppCaller) -> list[dict[str, Any]]:
        version = caller.installation.version
        declared = version.declared.tools_for(ToolCaller.AGENT)
        listed = self._listed(caller) if declared else {}
        tools = [
            {
                'name': tool.name,
                'description': tool.description,
                'inputSchema': listed[tool.name].get('inputSchema') or self.NO_INPUT,
                'annotations': {'readOnlyHint': bool((listed[tool.name].get('annotations') or {}).get('readOnlyHint'))},
            }
            for tool in declared
            if tool.name in listed
        ]
        if version.skills:
            tools.append(AppSkillTool().definition(version))
        return tools

    @staticmethod
    def cache_key(version_id: Any) -> str:
        return f'studio-apps:tools:{version_id}'

    @classmethod
    def forget(cls, version_id: Any) -> None:
        """For a version whose tools changed in place, as a dev install's do when its CLI connects again."""
        cache.delete(cls.cache_key(version_id))

    def _listed(self, caller: AppCaller) -> dict[str, dict[str, Any]]:
        key = self.cache_key(caller.installation.version_id)
        kept = cache.get(key)
        if kept is not None:
            return kept
        backend = AppBackend.serving(caller.installation)
        if backend is None:
            return {}
        try:
            result = AppMcpClient().ask(backend, caller, 'tools/list', {})
        except AppToolUnanswered:
            logger.warning('studio_apps: %s did not list its tools', caller.installation.pk, exc_info=True)
            return {}
        listed = {
            tool['name']: tool
            for tool in result.get('tools') or []
            if isinstance(tool, dict) and isinstance(tool.get('name'), str)
        }
        cache.set(key, listed, self.KEPT_SECONDS)
        return listed
