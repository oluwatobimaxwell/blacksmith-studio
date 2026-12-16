"""`SessionMessages` — a persistent session's messages, read from the moment it opens until it closes.

The SDK's own reader (`receive_response`) stops at a reply's result, and parses away any message it does not know.
A prompt suggestion is both: it comes after the result, while nothing reads, and the SDK has no type for it. So this
reads the session's raw messages throughout, offers each suggestion to `HeldSuggestion` as it arrives, telling it
too when a reply's result has been read, and parses the rest as the SDK would for the reply that reads them. It reads
the SDK's internals, which is why the SDK's version is pinned.
"""
from __future__ import annotations

import asyncio
from typing import Any, AsyncIterator

from services.claude_code.server.events import AgentEvent
from services.claude_code.server.held_suggestion import HeldSuggestion
from services.claude_code.server.prompt_suggestion import PromptSuggestion

__all__ = ['SessionMessages']

_ENDED = object()


class SessionMessages:
    def __init__(self, client: Any, *, suggestion: HeldSuggestion) -> None:
        self._client = client
        self._suggestion = suggestion
        self._queue: asyncio.Queue = asyncio.Queue()
        self._reader: asyncio.Task | None = None

    async def __aenter__(self) -> 'SessionMessages':
        self._reader = asyncio.create_task(self._read())
        return self

    async def __aexit__(self, *exc: Any) -> bool:
        if self._reader is not None:
            self._reader.cancel()
        return False

    async def reply(self) -> AsyncIterator[Any]:
        """A reply's messages, its result last, as `receive_response` gives them. Once the session's messages have
        ended, or failed, every reply after says so."""
        while True:
            item = await self._queue.get()
            if item is _ENDED or isinstance(item, BaseException):
                self._queue.put_nowait(item)
                if item is _ENDED:
                    return
                raise item
            yield item
            if AgentEvent.is_result(item):
                return

    async def _read(self) -> None:
        from claude_agent_sdk._internal.message_parser import parse_message

        try:
            async for data in self._client._query.receive_messages():
                if PromptSuggestion.is_one(data):
                    self._suggestion.offer(PromptSuggestion.text_of(data))
                    continue
                message = parse_message(data)
                if message is None:
                    continue
                self._queue.put_nowait(message)
                if AgentEvent.is_result(message):
                    self._suggestion.answered()
        except Exception as exc:
            self._queue.put_nowait(exc)
        else:
            self._queue.put_nowait(_ENDED)
