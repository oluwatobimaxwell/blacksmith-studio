"""`UnheardRuns` — turns waiting to start that nothing is trying to start."""

from __future__ import annotations

import logging
from datetime import timedelta

from django.utils import timezone

from apps.sprints.models import TaskRun, TaskRunState
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.task_work.run_waker import RunWaker

__all__ = ['UnheardRuns']

logger = logging.getLogger(__name__)

NEVER_STARTED = 'This turn never started. Send your message again to try once more.'


class UnheardRuns:
    """A queued run is tried again every so often while every machine is busy, and each try writes the row. One whose
    row nothing has written for longer than that had its task lost: dropped by a worker that restarted, or never
    picked up. Left alone it would wait forever, its chat saying it waits for a machine. So it is woken on a new line
    of tries, and one that has waited past every try it could have had is ended, saying so."""

    #: Past one try's wait, with room for a slow worker: nothing is trying it.
    MARGIN = timedelta(minutes=10)

    def __init__(self, runs: TaskRunService | None = None) -> None:
        self._runs = runs or TaskRunService()

    def sweep(self) -> list[str]:
        """Wake each unheard run, or end it when it has waited too long; the ids of those it woke or ended."""
        # Lazy: the task module loads the run services this is part of.
        from apps.ai.tasks.implement_task import AT_CAPACITY_DELAY_SECONDS, AT_CAPACITY_MAX_RETRIES

        now = timezone.now()
        one_try = timedelta(seconds=AT_CAPACITY_DELAY_SECONDS)
        every_try = one_try * (AT_CAPACITY_MAX_RETRIES + 1) + self.MARGIN
        unheard = TaskRun.objects.filter(state=TaskRunState.QUEUED, updated_at__lt=now - one_try - self.MARGIN)
        handled = []
        for run in unheard:
            if run.created_at < now - every_try:
                logger.warning('runs: run %s never started; ending it', run.pk)
                self._runs.mark(run, TaskRunState.FAILED, message=NEVER_STARTED)
            else:
                logger.warning('runs: nothing is trying run %s; waking it', run.pk)
                RunWaker().wake(run)
            handled.append(str(run.pk))
        return handled
