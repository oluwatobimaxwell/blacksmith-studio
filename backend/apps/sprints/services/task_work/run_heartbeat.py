"""`RunHeartbeat` — that a run's worker is still alive."""

from __future__ import annotations

import logging
import threading
from contextlib import contextmanager
from typing import Any, Iterator

from datetime import timedelta

from django.db import connection
from django.db.models import F
from django.db.models.functions import Coalesce
from django.utils import timezone

from apps.sprints.models import TaskRun, TaskRunState

__all__ = ['RunHeartbeat']

logger = logging.getLogger(__name__)


class RunHeartbeat:
    """While a worker works a run, a ticker beside it records every `EVERY`
    seconds that it is alive. It stops with the step, and dies with the
    worker: a worker that dies stops beating, which is what `DeadRuns`
    asks about. A step quiet for a long while, a test suite, an install,
    still beats."""

    EVERY = 90.0

    def __init__(self, run_id: Any, *, every: float = EVERY) -> None:
        self._run_id = run_id
        self._every = every

    @contextmanager
    def kept(self) -> Iterator[None]:
        stopped = threading.Event()
        ticker = threading.Thread(target=self._tick, args=(stopped,), name=f'heartbeat-{self._run_id}', daemon=True)
        ticker.start()
        try:
            yield
        finally:
            stopped.set()
            ticker.join(timeout=5)

    @staticmethod
    def heard() -> Coalesce:
        """When a run's worker was last heard from: its last beat, or else when it started, or was queued."""
        return Coalesce(F('last_seen_at'), F('started_at'), F('created_at'))

    @classmethod
    def silent(cls, runs: Any, *, for_: timedelta) -> Any:
        """The `runs` whose worker has not been heard from in `for_`."""
        return runs.annotate(heard=cls.heard()).filter(heard__lt=timezone.now() - for_)

    def beat(self) -> None:
        """Never raises: a heartbeat that fails must not end the run it is for."""
        try:
            TaskRun.objects.filter(pk=self._run_id, state=TaskRunState.RUNNING).update(last_seen_at=timezone.now())
        except Exception:
            logger.warning('flow: could not record that run %s is alive', self._run_id, exc_info=True)

    def _tick(self, stopped: threading.Event) -> None:
        try:
            while not stopped.is_set():
                self.beat()
                stopped.wait(self._every)
        finally:
            # The ticker's own connection, which nothing else will close.
            connection.close()
