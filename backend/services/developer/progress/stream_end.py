"""`StreamEnd` — a run's stream, closed the moment its reader is done."""

from __future__ import annotations

from contextlib import contextmanager
from typing import Any, Iterable, Iterator

__all__ = ['StreamEnd']


class StreamEnd:
    """Closes a stream its reader stopped short of.

    A reader stops at `done`, which leaves the run's generator paused
    at that line, its `finally` not yet run. Python runs it later, when
    the collector gets round to the generator — possibly minutes on,
    in whatever task that worker process is running by then. A run's
    `finally` removes its trees and releases its sandbox, so running it
    late removed a live run's tree from under it.

    Every layer that reads a stream holds it with this, so closing the
    outermost one closes each inside it in turn, down to the run.
    """

    @staticmethod
    @contextmanager
    def held(events: Iterable[Any]) -> Iterator[Iterable[Any]]:
        try:
            yield events
        finally:
            close = getattr(events, 'close', None)
            if close is not None:
                close()
