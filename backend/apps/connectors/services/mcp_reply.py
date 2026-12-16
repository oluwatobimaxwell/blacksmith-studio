"""`McpReply` — what a remote MCP server answered one POST with."""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from typing import Any

__all__ = ['McpReply']


@dataclass
class McpReply:
    status: int
    #: The JSON-RPC messages it sent back, whether as JSON or as a stream of events.
    messages: list[dict[str, Any]] = field(default_factory=list)
    #: The session the server keeps for this client, to send on every later call.
    session_id: str = ''

    @classmethod
    def read(cls, status: int, content_type: str, body: str, session_id: str = '') -> 'McpReply':
        """A reply as plain JSON or as server-sent events, whose `data:` lines each carry a message."""
        if not body.strip():
            return cls(status, [], session_id)
        if content_type.startswith('text/event-stream'):
            return cls(status, cls._events(body), session_id)
        parsed = json.loads(body)
        return cls(status, parsed if isinstance(parsed, list) else [parsed], session_id)

    def answer_to(self, request_id: Any) -> dict[str, Any] | None:
        """The reply to one request, past any notification the server sent before it."""
        return next((message for message in self.messages if message.get('id') == request_id and ('result' in message or 'error' in message)), None)

    def answers(self) -> list[dict[str, Any]]:
        """Every reply to a request, without the notifications between them."""
        return [message for message in self.messages if 'id' in message and ('result' in message or 'error' in message)]

    @staticmethod
    def _events(body: str) -> list[dict[str, Any]]:
        messages, data = [], []
        for line in [*body.splitlines(), '']:
            if line.startswith('data:'):
                data.append(line[5:].lstrip())
            elif not line.strip() and data:
                parsed = json.loads('\n'.join(data))
                messages.extend(parsed if isinstance(parsed, list) else [parsed])
                data = []
        return messages
