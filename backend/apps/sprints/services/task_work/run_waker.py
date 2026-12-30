"""`RunWaker` — a machine came free, and the run waiting longest gets it."""

from __future__ import annotations

import logging
from uuid import uuid4

from django.db import transaction
from django.utils import timezone

from apps.sprints.models import TaskRun, TaskRunState

__all__ = ['RunWaker']

logger = logging.getLogger(__name__)



class RunWaker:
    """Starts the longest-waiting run as soon as a machine is freed,
    rather than when its next scheduled try comes round.

    One run, not all of them: one machine came free, and waking every
    queued run would send all but one straight back to the long wait.
    The wake is a new line of tries on the run (`TaskRun.attempt`), so
    the try already scheduled finds itself replaced and stops.
    """

    #: A moment for the launcher to count the freed machine before the
    #: woken run asks for it. Asking too soon is refused, and a refused
    #: run goes back to the twenty-minute wait.
    DELAY_SECONDS = 10

    def wake_next(self) -> TaskRun | None:
        run = (
            TaskRun.objects.filter(state=TaskRunState.QUEUED)
            .order_by('created_at')
            .first()
        )
        return self.wake(run) if run is not None else None

    def wake(self, run: TaskRun) -> TaskRun | None:
        """This run, asked to start now, on a new line of tries. None when it
        is no longer waiting."""
        attempt = uuid4().hex
        # Only while it is still waiting: a run that started or was
        # stopped in the meantime keeps the line it has.
        # Written as a try: the sweep for runs nothing tries reads the row's time.
        claimed = TaskRun.objects.filter(pk=run.pk, state=TaskRunState.QUEUED).update(
            attempt=attempt, updated_at=timezone.now(),
        )
        if not claimed:
            return None
        logger.info('flow: waking run %s', run.pk)
        transaction.on_commit(lambda: self._enqueue(str(run.pk), attempt))
        return run

    def _enqueue(self, run_id: str, attempt: str) -> None:
        from apps.ai.tasks.implement_task import run_task_implementation

        run_task_implementation.apply_async(
            kwargs={'run_id': run_id, 'attempt': attempt}, countdown=self.DELAY_SECONDS,
        )
