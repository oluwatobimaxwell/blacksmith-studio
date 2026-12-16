"""`McpGateway` — an agent's calls to a connector, passed on with its credential and its tool settings applied."""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass
from typing import Any

from apps.connectors.enums import CallOutcome, ConnectorAuth, ToolSetting
from apps.connectors.exceptions import ConnectorRefused
from apps.connectors.models import Connector, ConnectorCall
from apps.connectors.services.connector_sign_in import ConnectorSignIn
from apps.connectors.services.mcp_client import McpClient
from apps.connectors.services.mcp_reply import McpReply
from apps.connectors.services.unconnected_server import UnconnectedServer

__all__ = ['GatewayAnswer', 'McpGateway']

logger = logging.getLogger(__name__)

TURNED_OFF = 'This tool is turned off for this workspace, so it was not called.'


@dataclass
class GatewayAnswer:
    status: int
    #: What goes back: one JSON-RPC message, several, or nothing (202) for notifications alone.
    body: Any = None
    session_id: str = ''


class McpGateway:
    """The agent speaks MCP to the gateway as if it were the server. Each POST is passed on with the connector's
    credential, except a call to a tool that is off, which is answered here as a tool error. The tools a workspace
    turned off are left out of what the agent is told the server has. Every tool call is logged, never its content."""

    def __init__(self, connector: Connector, *, project: Any, actor: Any) -> None:
        self._connector = connector
        self._project = project
        self._actor = actor

    def relay(self, payload: Any, *, session_id: str = '', protocol: str = '') -> GatewayAnswer:
        batch = payload if isinstance(payload, list) else [payload]
        methods = {message.get('id'): message.get('method') for message in batch if 'id' in message}
        answered, forward = self._refuse_tools_turned_off(batch)
        started = time.monotonic()
        reply_messages: list[dict[str, Any]] = []
        session = session_id
        if forward:
            body = forward if isinstance(payload, list) else forward[0]
            try:
                reply = self._post(body, forward, session_id=session_id, protocol=protocol)
                # Only the replies: a progress notification sent first would otherwise stand in for the result.
                reply_messages, session = reply.answers(), reply.session_id
            except ConnectorRefused as refused:
                reply_messages = [self._error(message['id'], str(refused)) for message in forward if 'id' in message]
        reply_messages = [self._without_tools_turned_off(message, methods) for message in reply_messages]
        self._log_calls(forward, reply_messages, started)
        messages = [*answered, *reply_messages]
        if not messages:
            return GatewayAnswer(202, None, session)
        return GatewayAnswer(200, messages if isinstance(payload, list) else messages[0], session)

    def _post(self, body: Any, forward: list[dict[str, Any]], *, session_id: str, protocol: str) -> McpReply:
        """Passed on with the connector's credential; for one its members sign in to, with the chat's owner's token,
        refreshed once if the server turns it down, and answered here when they have no sign-in that works."""
        if self._connector.auth != ConnectorAuth.OAUTH:
            return McpClient(self._connector).post(body, session_id=session_id, protocol=protocol)
        sign_in = ConnectorSignIn()
        token = sign_in.token_for(self._connector, self._actor)
        reply = self._signed_in_post(token, body, forward, session_id=session_id, protocol=protocol) if token else None
        if reply is not None and reply.status == 401:
            token = sign_in.token_for(self._connector, self._actor, refresh=True)
            reply = self._signed_in_post(token, body, forward, session_id=session_id, protocol=protocol) if token else None
        if reply is None or reply.status == 401:
            sign_in.forget(self._connector, self._actor)
            return McpReply(200, UnconnectedServer(self._connector).answer(forward), session_id)
        return reply

    def _signed_in_post(self, token: str, body: Any, forward: list[dict[str, Any]], *, session_id: str, protocol: str) -> McpReply:
        """An agent that began before its owner signed in has no session with the server, so one is opened for it."""
        client = McpClient(self._connector, token=token)
        if not session_id and not any(message.get('method') == 'initialize' for message in forward):
            session_id = client.open_session()
        return client.post(body, session_id=session_id, protocol=protocol)

    def _refuse_tools_turned_off(self, batch: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
        answered, forward = [], []
        for message in batch:
            tool = self._tool_of(message)
            if tool is not None and self._connector.setting_of(tool) != ToolSetting.ON:
                answered.append({'jsonrpc': '2.0', 'id': message.get('id'), 'result': {
                    'content': [{'type': 'text', 'text': TURNED_OFF}], 'isError': True,
                }})
                self._log(tool, CallOutcome.REFUSED, 0)
            else:
                forward.append(message)
        return answered, forward

    def _without_tools_turned_off(self, message: dict[str, Any], methods: dict[Any, Any]) -> dict[str, Any]:
        if methods.get(message.get('id')) != 'tools/list' or 'result' not in message:
            return message
        tools = [tool for tool in message['result'].get('tools') or [] if self._connector.setting_of(tool.get('name', '')) == ToolSetting.ON]
        return {**message, 'result': {**message['result'], 'tools': tools}}

    def _log_calls(self, forward: list[dict[str, Any]], replies: list[dict[str, Any]], started: float) -> None:
        took = int((time.monotonic() - started) * 1000)
        by_id = {reply.get('id'): reply for reply in replies}
        for message in forward:
            tool = self._tool_of(message)
            if tool is None:
                continue
            reply = by_id.get(message.get('id')) or {}
            failed = 'error' in reply or bool((reply.get('result') or {}).get('isError')) or not reply
            self._log(tool, CallOutcome.ERROR if failed else CallOutcome.OK, took)

    def _log(self, tool: str, outcome: str, took: int) -> None:
        try:
            ConnectorCall.objects.create(
                connector=self._connector, project=self._project, actor=self._actor, tool=tool[:200], outcome=outcome, duration_ms=took,
            )
        except Exception:
            logger.warning('connectors: could not log a call to %s', self._connector.pk, exc_info=True)

    @staticmethod
    def _tool_of(message: dict[str, Any]) -> str | None:
        if message.get('method') != 'tools/call':
            return None
        return str((message.get('params') or {}).get('name') or '')

    @staticmethod
    def _error(message_id: Any, text: str) -> dict[str, Any]:
        return {'jsonrpc': '2.0', 'id': message_id, 'error': {'code': -32000, 'message': text}}
