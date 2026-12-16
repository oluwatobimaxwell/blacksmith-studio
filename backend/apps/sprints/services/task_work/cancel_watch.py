"""`CancelWatch` — a run's stream, ended once somebody stops the run."""

from __future__ import annotations

import logging
import time
from typing import Any, Callable, Iterable, Iterator

from apps.sprints.models import TaskRun, TaskRunState

__all__ = ['CancelWatch']

logger = logging.getLogger(__name__)

#: How often the row is asked. A stop lands within this of the next thing
#: the agent does, and a run's reads stay off the database otherwise.
CHECK_EVERY_SECONDS = 5.0


class CancelWatch:
    """Stop marks the run cancelled and takes a sandbox's container away. A
    run on the shared sidecar has no container of its own to take, so its
    stream is ended here instead: closing it hangs up on the sidecar, which
    stops the agent before it can land or push anything."""

    def __init__(self, run: TaskRun, *, clock: Callable[[], float] = time.monotonic) -> None:
        self._run_id = run.pk
        self._clock = clock
        self._next = 0.0

    def watching(self, events: Iterable[dict[str, Any]]) -> Iterator[dict[str, Any]]:
        from services.developer.progress import StreamEnd

        with StreamEnd.held(events):
            for event in events:
                yield event
                if self._stopped():
                    logger.info('flow: run %s was stopped; ending its stream', self._run_id)
                    return

    def _stopped(self) -> bool:
        now = self._clock()
        if now < self._next:
            return False
        self._next = now + CHECK_EVERY_SECONDS
        return TaskRun.objects.filter(pk=self._run_id, state=TaskRunState.CANCELLED).exists()
