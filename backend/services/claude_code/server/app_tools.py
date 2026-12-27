"""`AppTools` — what the agent may ask the app for, through its run's grant.

One in-process MCP server, `blacksmith`, with the tools the backend lists for the session when it starts (`load`):
the backend owns them, so they are never written twice. Each is called by name under the grant's base, and the
backend decides which ticket from the token in it: the agent names nothing, so it can reach nothing else. Every tool
answers in words, and never raises: a tool that throws ends the agent's turn for nothing.
"""

from __future__ import annotations

import asyncio
import json
import logging
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

from services.claude_code.server.app_tool_spec import AppToolSpec
from services.claude_code.server.tool_content import ToolContent

__all__ = ['AppTools']

logger = logging.getLogger(__name__)

_SERVER = 'blacksmith'

#: An answer still to come, as a 202 with its `Location`: asked again there, a little less often each time.
_FIRST_POLL_SECONDS = 3
_MOST_POLL_SECONDS = 15
#: However long the app takes, past this the tool stops asking. The app ends a wait sooner, by its own rules.
_POLL_FOR_SECONDS = 25 * 60
#: Where the session's tools are listed, and each called by name.
_TOOLS_PATH = 'tools'


class AppTools:
    SERVER = _SERVER

    def __init__(self, base_url: str) -> None:
        self._base = base_url.rstrip('/')
        self._specs: tuple[AppToolSpec, ...] = ()

    def load(self) -> 'AppTools':
        """With the tools the backend gives this session. Anything that goes wrong leaves the session without them,
        rather than without a start."""
        try:
            with urllib.request.urlopen(urllib.request.Request(f'{self._base}/{_TOOLS_PATH}'), timeout=10) as response:
                found = json.loads(response.read()).get('tools') or []
        except (urllib.error.URLError, OSError, ValueError, AttributeError):
            logger.warning("app tools: could not list the session's tools", exc_info=True)
            found = []
        self._specs = tuple(
            AppToolSpec(
                each['name'], each.get('description') or '', each.get('input_schema') or {'type': 'object'},
                is_read_only=each.get('read_only') is True,
            )
            for each in found if isinstance(each, dict) and each.get('name')
        )
        return self

    def allowed(self) -> tuple[str, ...]:
        """Every tool the session has, as the CLI's allow-list names it."""
        return tuple(self._cli_name(spec) for spec in self._specs)

    def read_only(self) -> tuple[str, ...]:
        """The tools that only read, as the CLI names them."""
        return tuple(self._cli_name(spec) for spec in self._specs if spec.is_read_only)

    @staticmethod
    def _cli_name(spec: AppToolSpec) -> str:
        return f'mcp__{_SERVER}__{spec.name}'

    def server(self) -> Any:
        from claude_agent_sdk import create_sdk_mcp_server, tool

        def handler(spec: AppToolSpec) -> Any:
            @tool(spec.name, spec.description, spec.schema)
            async def call(args: dict[str, Any]) -> dict[str, Any]:
                text, content_type, is_refused = await asyncio.to_thread(self.answer, spec.name, args)
                # A refusal is marked as one, so the run keeps it as a refusal and its card can say so.
                return {'content': ToolContent.blocks(text, content_type), 'is_error': is_refused}

            return call

        return create_sdk_mcp_server(name=self.SERVER, version='1.0.0', tools=[handler(spec) for spec in self._specs])

    def call(self, name: str, args: dict[str, Any] | None = None) -> str:
        """The app's answer, or a sentence saying it could not be had."""
        return self.answer(name, args)[0]

    def answer(self, name: str, args: dict[str, Any] | None = None) -> tuple[str, str, bool]:
        """The app's answer, its type and whether the app refused the call, or a sentence saying it could not be
        had."""
        url = f'{self._base}/{_TOOLS_PATH}/{urllib.parse.quote(name)}'
        request = urllib.request.Request(
            url, data=json.dumps(args or {}).encode(), method='POST', headers={'Content-Type': 'application/json'},
        )
        try:
            status, text, location, content_type = self._fetch(request, name, timeout=90)
        except (urllib.error.URLError, OSError):
            logger.warning('%s: the app could not be reached', name, exc_info=True)
            return f"{name} couldn't reach the app just now. Carry on, and say so in your reply.", '', True
        if status == 202 and location:
            return self._polled(name, urllib.parse.urljoin(url, location)), '', False
        return text, content_type, status >= 400

    def _polled(self, name: str, url: str) -> str:
        """Asked again, while the app says 202, for an answer that waits on the developer."""
        deadline = time.monotonic() + _POLL_FOR_SECONDS
        wait = _FIRST_POLL_SECONDS
        while time.monotonic() < deadline:
            time.sleep(wait)
            wait = min(wait * 1.5, _MOST_POLL_SECONDS)
            try:
                status, text, _, _ = self._fetch(urllib.request.Request(url), name, timeout=30)
            except (urllib.error.URLError, OSError):
                logger.warning('%s: the app could not be reached while waiting', name, exc_info=True)
                continue
            if status != 202:
                return text
        return f'{name} got no answer in time. Say so in your reply, and ask the developer about it.'

    @staticmethod
    def _fetch(request: urllib.request.Request, name: str, *, timeout: float) -> tuple[int, str, str, str]:
        """The app's status, its words, its `Location` and its type. A refusal is its words too."""
        try:
            with urllib.request.urlopen(request, timeout=timeout) as response:
                text = response.read().decode('utf-8', errors='replace')
                headers = getattr(response, 'headers', None) or {}
                return (
                    getattr(response, 'status', 200),
                    text,
                    headers.get('Location') or '',
                    headers.get('Content-Type') or '',
                )
        except urllib.error.HTTPError as exc:
            return exc.code, exc.read().decode('utf-8', errors='replace').strip() or f'The app refused {name}.', '', ''
