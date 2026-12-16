"""`OpenQuestions` — the calls a session's agent is waiting on the developer to answer: a question it asked, or a plan
it presented.

The agent's call waits here, inside its turn, until `/run/answer` brings the answer, a message the developer writes
answers it in their own words, or the reply is stopped. Answers arrive on the request's thread; each is handed to the
session's loop, the only one that settles them.

It also keeps how long the agent has spent waiting, so a reply's time limit counts only its own work.
"""
from __future__ import annotations

import asyncio
import time
from typing import Any, Callable

from services.claude_code.server.answer import Answer
from services.claude_code.server.answer_kind import AnswerKind
from services.claude_code.server.answer_taken import AnswerTaken
from services.claude_code.server.open_call import OpenCall

__all__ = ['OpenQuestions']


class OpenQuestions:
    def __init__(self, loop: asyncio.AbstractEventLoop, *, clock: Callable[[], float] = time.monotonic) -> None:
        self._loop = loop
        self._clock = clock
        self._open: dict[str, OpenCall] = {}
        self._waited = 0.0
        self._since: float | None = None

    async def ask(self, question_id: str, asked: dict[str, Any], kind: AnswerKind) -> Answer:
        """The developer's answer to the call `question_id`, as `kind` reads it, once it comes."""
        future: asyncio.Future[Answer] = self._loop.create_future()
        if not self._open:
            self._since = self._clock()
        self._open[question_id] = OpenCall(asked, kind, future)
        try:
            return await future
        finally:
            self._open.pop(question_id, None)
            if not self._open and self._since is not None:
                self._waited += self._clock() - self._since
                self._since = None

    @property
    def is_open(self) -> bool:
        return bool(self._open)

    def waited(self) -> float:
        """Seconds spent with a call waiting, the one waiting now included."""
        now = self._waited
        if self._since is not None:
            now += self._clock() - self._since
        return now

    def answer(self, question_id: str, payload: Any) -> AnswerTaken:
        """From any thread: the answer to `question_id` as `/run/answer` is sent it, read by the call's own kind."""
        found = self._open.get(question_id)
        if found is None:
            return AnswerTaken.NOT_OPEN
        answer = found.kind.parse(payload)
        if answer is None:
            return AnswerTaken.BAD
        self._loop.call_soon_threadsafe(self._settle, question_id, lambda entry: answer)
        return AnswerTaken.TAKEN

    def answer_with(self, text: str) -> bool:
        """From any thread: a message the developer wrote, as the answer to every call waiting. Whether any was."""
        if not self._open or not text.strip():
            return False
        for question_id in list(self._open):
            self._loop.call_soon_threadsafe(self._settle, question_id, lambda entry: entry.kind.typed(text, entry.asked))
        return True

    def withdraw(self, answer: Answer) -> None:
        """On the session's loop: every waiting call given `answer`, as the reply stops."""
        for question_id in list(self._open):
            self._settle(question_id, lambda entry: answer)

    def _settle(self, question_id: str, answer_for: Callable[[OpenCall], Answer]) -> None:
        found = self._open.get(question_id)
        if found is None or found.future.done():
            return
        found.future.set_result(answer_for(found))
