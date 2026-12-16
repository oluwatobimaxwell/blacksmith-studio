"""`McpClient` — the backend speaking MCP to a connector's server, with its credential, pinned to its checked address."""

from __future__ import annotations

import json
import logging
from typing import Any

import requests

from utils.secret_box import SecretBox

from apps.connectors.enums import ConnectorAuth
from apps.connectors.exceptions import ConnectorRefused
from apps.connectors.services.mcp_reply import McpReply
from apps.connectors.services.pinned_http import PinnedHttp

__all__ = ['McpClient']

logger = logging.getLogger(__name__)

PROTOCOL_VERSION = '2025-06-18'
UNREACHABLE = "The connector's server could not be reached."


class McpClient:
    def __init__(self, connector: Any, *, token: str = '') -> None:
        """`token`: the member's own, for a connector they sign in to."""
        self._connector = connector
        self._token = token

    def post(self, payload: Any, *, session_id: str = '', protocol: str = '') -> McpReply:
        """One POST of JSON-RPC to the server, its address checked and pinned first and its credential added. Refused in
        words when it cannot be reached or answers with something that is not MCP."""
        headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json, text/event-stream',
            'MCP-Protocol-Version': protocol or PROTOCOL_VERSION,
            **({'Mcp-Session-Id': session_id} if session_id else {}),
            **self._credential(),
        }
        try:
            response = PinnedHttp.request('POST', self._connector.url, data=json.dumps(payload), headers=headers)
            return McpReply.read(
                response.status_code, response.headers.get('content-type', ''), response.text,
                response.headers.get('mcp-session-id', '') or session_id,
            )
        except (requests.RequestException, ValueError) as exc:
            logger.warning('connectors: %s did not answer as MCP', self._connector.pk, exc_info=True)
            raise ConnectorRefused(UNREACHABLE) from exc

    def list_tools(self) -> list[dict[str, Any]]:
        """The server's tools, every page of them, from a session of its own."""
        session = self.open_session()
        tools: list[dict[str, Any]] = []
        cursor = None
        for page in range(2, 50):
            reply = self.post(
                {'jsonrpc': '2.0', 'id': page, 'method': 'tools/list', 'params': {'cursor': cursor} if cursor else {}},
                session_id=session,
            )
            result = self._raise_on_error(reply, page)
            tools.extend(result.get('tools') or [])
            cursor = result.get('nextCursor')
            if not cursor:
                break
        return tools

    def open_session(self) -> str:
        """A session of the backend's own with the server: its id, or '' for a server that keeps none."""
        opened = self.post({
            'jsonrpc': '2.0', 'id': 1, 'method': 'initialize',
            'params': {'protocolVersion': PROTOCOL_VERSION, 'capabilities': {}, 'clientInfo': {'name': 'Blacksmith Studio', 'version': '1'}},
        })
        self._raise_on_error(opened, 1)
        self.post({'jsonrpc': '2.0', 'method': 'notifications/initialized'}, session_id=opened.session_id)
        return opened.session_id

    def _credential(self) -> dict[str, str]:
        connector = self._connector
        if connector.auth == ConnectorAuth.OAUTH:
            return {'Authorization': f'Bearer {self._token}'} if self._token else {}
        if connector.auth != ConnectorAuth.HEADER or not connector.sealed_credential:
            return {}
        return {connector.header_name: SecretBox.default().open(connector.sealed_credential)}

    @staticmethod
    def _raise_on_error(reply: McpReply, request_id: int) -> dict[str, Any]:
        """The result of the reply to `request_id`, or refused when the server turned it down."""
        if reply.status in (401, 403):
            raise ConnectorRefused('The server turned down the credential. Check it and try again.')
        message = reply.answer_to(request_id)
        if reply.status >= 400 or message is None or 'error' in message:
            raise ConnectorRefused(UNREACHABLE)
        return message['result']
