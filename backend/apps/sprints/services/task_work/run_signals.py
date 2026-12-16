"""`RunSignals` — what the developer asked of a chat session from the page.

The page is served by one process and the session is streamed by a worker
in another, so the ask is left where the worker looks: it reads these on
every event its session sends, which a waiting session sends every couple
of seconds.
"""

from __future__ import annotations

from typing import Any

from django.core.cache import cache

__all__ = ['RunSignals']

#: Long past any session: a signal nobody read is not left behind for ever.
TTL_SECONDS = 6 * 3_600


class RunSignals:
    def __init__(self, run_id: Any) -> None:
        self._key = f'run-signals:{run_id}'

    def interrupt(self) -> None:
        """Stop the reply in progress; the session carries on."""
        cache.set(f'{self._key}:interrupt', True, TTL_SECONDS)

    def rebuild(self) -> None:
        """Once the session has ended, take its sandbox away rather than keep it for the next one. The end itself is
        the run's `end_asked_at`, which the page reads too; see `SessionEnding`."""
        cache.set(f'{self._key}:rebuild', True, TTL_SECONDS)

    def take_rebuild(self) -> bool:
        """Whether the sandbox should go once the session has ended. Once only."""
        return self._take('rebuild')

    def take_interrupt(self) -> bool:
        """Whether a stop was asked for since this was last asked. Once only."""
        return self._take('interrupt')

    def _take(self, signal: str) -> bool:
        """Whether `signal` was asked for, cleared as it is read."""
        key = f'{self._key}:{signal}'
        asked = bool(cache.get(key))
        if asked:
            cache.delete(key)
        return asked
