"""`PromptStream` — the prompt of a session that can be written to.

The SDK takes a stream of user turns in place of a string, and keeps
the CLI listening for as long as the stream is open. This one opens
with the task and then passes on whatever arrives in the session, and
it ends the first time a turn ends with nothing waiting. What arrives
after that is refused by the session, so its sender can keep it for
the next one.
"""
from __future__ import annotations

import asyncio
from typing import Any, AsyncIterator

from services.claude_code.server.sessions import Session
from services.claude_code.server.turn_content import Content, TurnContent

__all__ = ['PromptStream']


class PromptStream:
    def __init__(self, prompt: Content, session: Session) -> None:
        self._prompt = prompt
        self._session = session
        self._turn_ended = asyncio.Event()

    def turn_ended(self) -> None:
        self._turn_ended.set()

    def __aiter__(self) -> AsyncIterator[dict[str, Any]]:
        return self._turns()

    async def _turns(self) -> AsyncIterator[dict[str, Any]]:
        yield TurnContent.turn(self._prompt)
        while True:
            if self._turn_ended.is_set() and not self._session.has_waiting():
                self._session.close()
                return
            said = asyncio.ensure_future(self._session.next())
            ended = asyncio.ensure_future(self._turn_ended.wait())
            done, _ = await asyncio.wait({said, ended}, return_when=asyncio.FIRST_COMPLETED)
            if said in done:
                ended.cancel()
                self._turn_ended.clear()
                yield TurnContent.turn(said.result())
            else:
                said.cancel()
