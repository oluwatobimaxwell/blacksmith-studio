"""`UnconnectedServer` — a connector answering for itself while the chat's owner has not signed in to its service."""

from __future__ import annotations

from typing import Any

from apps.connectors.models import Connector

__all__ = ['UnconnectedServer']

PROTOCOL_VERSION = '2025-06-18'


class UnconnectedServer:
    """The agent still learns the connector's tools, as last listed, so it can say what signing in would let it do;
    a call to one is answered with how to sign in, rather than failing the session."""

    def __init__(self, connector: Connector) -> None:
        self._connector = connector

    def answer(self, batch: list[dict[str, Any]]) -> list[dict[str, Any]]:
        return [self._answer(message) for message in batch if 'id' in message]

    def _answer(self, message: dict[str, Any]) -> dict[str, Any]:
        method, request_id = message.get('method'), message.get('id')
        if method == 'initialize':
            asked = (message.get('params') or {}).get('protocolVersion') or PROTOCOL_VERSION
            return self._result(request_id, {
                'protocolVersion': asked, 'capabilities': {'tools': {}}, 'serverInfo': {'name': self._connector.name, 'version': '1'},
            })
        if method == 'tools/list':
            return self._result(request_id, {'tools': [
                {'name': tool['name'], 'description': tool.get('description', ''), 'inputSchema': tool.get('input_schema') or {'type': 'object'}}
                for tool in self._connector.tools
            ]})
        if method == 'tools/call':
            return self._result(request_id, {'isError': True, 'content': [{'type': 'text', 'text': (
                f"This chat's owner has not signed in to {self._connector.name}, so it was not called. Tell them they "
                'can connect it from the Connectors button under the chat box, then ask again.'
            )}]})
        if method == 'ping':
            return self._result(request_id, {})
        return {'jsonrpc': '2.0', 'id': request_id, 'error': {'code': -32601, 'message': f'{method} is not available.'}}

    @staticmethod
    def _result(request_id: Any, result: dict[str, Any]) -> dict[str, Any]:
        return {'jsonrpc': '2.0', 'id': request_id, 'result': result}
