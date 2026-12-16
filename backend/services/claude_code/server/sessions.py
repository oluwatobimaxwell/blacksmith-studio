"""Sessions that can be written to while they run.

A streamed run asked to be interactive gets a `Session`: its id goes
out as the stream's first event, and `POST /run/input` puts a message
in it from whatever thread the request arrived on. The session's own
loop is the only one that reads it.
"""
from __future__ import annotations

import asyncio
import threading
import uuid
from pathlib import Path
from typing import Any

from services.claude_code.server.open_questions import OpenQuestions
from services.claude_code.server.plan_mode import PlanMode
from services.claude_code.server.turn_content import Content, TurnContent

__all__ = ['CLOSE', 'Session', 'Sessions']


#: Put in the queue to end a persistent session.
CLOSE = object()


class Session:
    def __init__(self, loop: asyncio.AbstractEventLoop, *, cwd: 'Path | None' = None) -> None:
        self.id = uuid.uuid4().hex
        self._loop = loop
        #: The tree it works in, where files sent to it are saved.
        self.cwd = cwd
        self._queue: asyncio.Queue[Any] = asyncio.Queue()
        self._closed = False
        #: Set when somebody asks the reply in progress to stop.
        self.interrupted = asyncio.Event()
        #: Set when somebody asks the session to end: its reply is stopped, and cut short if it will not stop.
        self.ending = asyncio.Event()
        #: What the agent asked the developer and is waiting on, inside its reply.
        self.questions = OpenQuestions(loop)
        #: Whether the reply is being planned (`/plan`), before anything is changed.
        self.plan = PlanMode()

    @property
    def is_closed(self) -> bool:
        return self._closed

    def put(self, content: Content, *, said: str | None = None) -> bool:
        """From any thread. False once the session will read nothing more. While the agent waits on a question, the
        message is the developer's answer to it, in their own words (`said`, as they wrote it; for a plan, what to
        change in it), rather than a message for after the reply."""
        if self._closed:
            return False
        if self.questions.answer_with(said if said is not None else TurnContent.text_of(content)):
            return True
        self._loop.call_soon_threadsafe(self._queue.put_nowait, content)
        return True

    def interrupt(self) -> bool:
        """From any thread: stop the reply in progress, keep the session."""
        if self._closed:
            return False
        self._loop.call_soon_threadsafe(self.interrupted.set)
        return True

    def end(self) -> bool:
        """From any thread: end a persistent session, its reply in progress stopped first."""
        if self._closed:
            return False
        self._loop.call_soon_threadsafe(self._end_now)
        return True

    def _end_now(self) -> None:
        self.ending.set()
        self.interrupted.set()
        self._queue.put_nowait(CLOSE)

    def close(self) -> None:
        self._closed = True

    def has_waiting(self) -> bool:
        return not self._queue.empty()

    async def next(self) -> Any:
        """The next message, or `CLOSE`."""
        return await self._queue.get()

    def waiting(self) -> list[Any]:
        """Everything already queued, taken."""
        taken = []
        while not self._queue.empty():
            taken.append(self._queue.get_nowait())
        return taken


class Sessions:
    """Every open session in this process, by id."""

    _open: dict[str, Session] = {}
    _lock = threading.Lock()

    @classmethod
    def add(cls, session: Session) -> None:
        with cls._lock:
            cls._open[session.id] = session

    @classmethod
    def get(cls, session_id: str) -> Session | None:
        with cls._lock:
            return cls._open.get(session_id)

    @classmethod
    def remove(cls, session: Session) -> None:
        session.close()
        with cls._lock:
            cls._open.pop(session.id, None)
