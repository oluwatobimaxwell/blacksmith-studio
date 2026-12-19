"""`AppMcpClient` — Studio asking an app's backend one MCP request, as a person's agent does."""

from __future__ import annotations

import json
from typing import Any, ClassVar

import requests

from apps.studio_apps.agent_tools.app_tool_unanswered import AppToolUnanswered
from apps.studio_apps.models import AppBackend
from apps.studio_apps.proxying import AppServerTooLarge
from apps.studio_apps.services.app_server_proxy import AppServerProxy
from apps.studio_apps.tokens import AppCaller

__all__ = ['AppMcpClient']


class AppMcpClient:
    """Plain JSON-RPC over one POST to the backend's `studio/mcp`, with no session: the backend is told who it acts
    for and gets the person's token, as for a screen's call."""

    PATH: ClassVar[str] = 'studio/mcp'
    HEADERS: ClassVar[dict[str, str]] = {'Content-Type': 'application/json', 'Accept': 'application/json'}

    def ask(self, backend: AppBackend, caller: AppCaller, method: str, params: dict[str, Any]) -> dict[str, Any]:
        """The request's result."""
        body = json.dumps({'jsonrpc': '2.0', 'id': 1, 'method': method, 'params': params}).encode()
        try:
            answer = AppServerProxy().forward(
                backend, caller, method='POST', path=self.PATH, query='', headers=self.HEADERS, body=body
            )
            reply = json.loads(answer.body)
        except (requests.RequestException, AppServerTooLarge, ValueError) as exc:
            raise AppToolUnanswered from exc
        if answer.status != 200 or not isinstance(reply, dict) or not isinstance(reply.get('result'), dict):
            raise AppToolUnanswered
        return reply['result']
