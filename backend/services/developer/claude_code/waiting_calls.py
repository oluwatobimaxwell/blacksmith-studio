from __future__ import annotations

from typing import Any

__all__ = ['WaitingCalls']

#: A tool call the agent waits on the developer for: a question, or a plan to approve.
WAITS_ON = ('ask', 'plan')


class WaitingCalls:
    """The calls a session's agent is waiting on the developer for, read off its stream: a question or a plan opens
    one, its `answered` event closes it. Answers are looked for only while one is open."""

    def __init__(self) -> None:
        self._open: set[str] = set()

    def see(self, event: dict[str, Any]) -> None:
        call = str(event.get('id') or '')
        if not call:
            return
        if event.get('kind') == 'tool' and any(isinstance(event.get(key), dict) for key in WAITS_ON):
            self._open.add(call)
        elif event.get('kind') == 'answered':
            self._open.discard(call)

    def __bool__(self) -> bool:
        return bool(self._open)
