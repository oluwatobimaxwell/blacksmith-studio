"""`RunAnswers` — the developer's answers to the questions a chat session's agent is waiting on.

The page is served by one process and the session is streamed by a worker in another, so an answer is left where the
worker looks, as a stop is (`RunSignals`): it reads them on every event its session sends, and a session waiting on an
answer beats every couple of seconds.
"""

from __future__ import annotations

from typing import Any

from django.core.cache import cache

from apps.sprints.services.task_work.run_signals import TTL_SECONDS

__all__ = ['RunAnswers']


class RunAnswers:
    def __init__(self, run_id: Any) -> None:
        self._key = f'run-answers:{run_id}'

    def give(self, question: str, body: dict[str, Any]) -> None:
        """The answer to `question`, the id of the agent's `AskUserQuestion` call; a later one replaces it."""
        waiting = self.waiting()
        waiting[question] = body
        cache.set(self._key, waiting, TTL_SECONDS)

    def waiting(self) -> dict[str, dict[str, Any]]:
        """Each answer not yet handed to the session, by question."""
        return dict(cache.get(self._key) or {})

    def handed_over(self, question: str) -> None:
        waiting = self.waiting()
        if waiting.pop(question, None) is not None:
            cache.set(self._key, waiting, TTL_SECONDS)
