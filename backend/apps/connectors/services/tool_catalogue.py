"""`ToolCatalogue` — a server's tools, as a connector keeps and shows them."""

from __future__ import annotations

from typing import Any

__all__ = ['ToolCatalogue']


class ToolCatalogue:
    @staticmethod
    def kept(tools: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """What is kept of each tool: its name, what it does, whether the server says it only reads, and what it takes,
        so its tools can be told to an agent whose owner has not signed in yet."""
        return [
            {
                'name': str(tool.get('name') or ''),
                'description': str(tool.get('description') or '')[:500],
                'read_only': bool((tool.get('annotations') or {}).get('readOnlyHint')),
                'input_schema': tool.get('inputSchema') if isinstance(tool.get('inputSchema'), dict) else {'type': 'object'},
            }
            for tool in tools
            if tool.get('name')
        ]

    @staticmethod
    def shown(connector: Any) -> list[dict[str, Any]]:
        """Each tool with its setting, for the workspace's settings page."""
        return [
            {'name': tool['name'], 'description': tool['description'], 'read_only': tool['read_only'], 'setting': connector.setting_of(tool['name'])}
            for tool in connector.tools
        ]
