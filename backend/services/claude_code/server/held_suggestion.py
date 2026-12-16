"""`HeldSuggestion` — a reply's prompt suggestion, said once the reply has ended.

The CLI writes it after the reply's result, which can be read before the reply has finished ending; held till then, it
always comes after the reply it follows. One read during a reply, before its result, is an earlier reply's, overtaken
by the message since, and is dropped when the result is read.
"""
from __future__ import annotations

from typing import Callable

from services.claude_code.server.events import SUGGESTION, AgentEvent

__all__ = ['HeldSuggestion']


class HeldSuggestion:
    def __init__(self, emit: Callable[[AgentEvent], None]) -> None:
        self._emit = emit
        self._replying = False
        self._held = ''

    def replying(self) -> None:
        self._replying = True
        self._held = ''

    def answered(self) -> None:
        self._held = ''

    def ended(self) -> None:
        self._replying = False
        held, self._held = self._held, ''
        if held:
            self._say(held)

    def offer(self, text: str) -> None:
        if not text:
            return
        if self._replying:
            self._held = text
        else:
            self._say(text)

    def _say(self, text: str) -> None:
        self._emit(AgentEvent(SUGGESTION, text=text))
