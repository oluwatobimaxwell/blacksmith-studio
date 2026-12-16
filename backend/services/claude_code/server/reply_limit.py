"""`ReplyLimit` — how long a reply may work, the time it spent waiting on the developer left out.

A question the agent asked waits inside its reply for as long as the developer takes. That is their time, not the
agent's, so it does not count against `config.timeout_seconds`, and a reply is never cut short while it waits.
"""
from __future__ import annotations

import time
from typing import Callable

from services.claude_code.server.open_questions import OpenQuestions

__all__ = ['ReplyLimit']


class ReplyLimit:
    #: How often a reply waiting on the developer is looked at again.
    WAITING_POLL_SECONDS = 5.0

    def __init__(
        self, seconds: float, questions: OpenQuestions, *, clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._seconds = seconds
        self._questions = questions
        self._clock = clock
        self._start = clock()

    def worked(self) -> float:
        return self._clock() - self._start - self._questions.waited()

    def left(self) -> float:
        """How long to wait before looking again."""
        if self._questions.is_open:
            return self.WAITING_POLL_SECONDS
        return max(self._seconds - self.worked(), 0.0)

    def is_spent(self) -> bool:
        return not self._questions.is_open and self.worked() >= self._seconds
