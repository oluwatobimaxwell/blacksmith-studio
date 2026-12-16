"""`SessionEnding` — a chat session asked to end, and ended for it when its worker is gone."""

from __future__ import annotations

import logging
from datetime import timedelta
from typing import Any

from django.utils import timezone

from apps.sprints.models import RunStopReason, TaskRun, TaskRunState
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.task_work.run_heartbeat import RunHeartbeat
from apps.sprints.services.task_work.run_salvage import RunSalvage
from apps.sprints.services.task_work.run_signals import RunSignals
from apps.sprints.services.task_work.step_context import StepContext

__all__ = ['SessionEnding']

logger = logging.getLogger(__name__)

FORCED = 'The session stopped responding while it was ending, so it was stopped. What it wrote is saved on the branch.'


class SessionEnding:
    """Asked to end, a session stops its reply, pushes what it changed and frees its sandbox, in seconds: the run's
    `end_asked_at` is what its worker reads, and what the page shows as ending until it has. A session whose worker
    is no longer heard from cannot end itself, so `DeadRuns` hands it here rather than carrying it on: its work is
    saved onto the branch, the run stopped, and its sandbox taken away."""

    #: Two heartbeats missed: sooner than an ordinary dead run, since nothing is left for it to do but end.
    SILENT_FOR = timedelta(seconds=RunHeartbeat.EVERY * 2)

    def __init__(self, runs: TaskRunService | None = None) -> None:
        self._runs = runs or TaskRunService()

    def ask(self, run: TaskRun, *, rebuild: bool = False) -> None:
        if rebuild:
            RunSignals(run.pk).rebuild()
        if run.end_asked_at is None:
            self._runs.mark(run, run.state, end_asked_at=timezone.now())

    def end_unheard(self) -> list[str]:
        """Stop every session asked to end whose worker has gone quiet, and send each to have its work saved and its
        sandbox taken away."""
        from apps.sprints.tasks import take_down_ended_session

        ended = []
        asked = TaskRun.objects.filter(state=TaskRunState.RUNNING, end_asked_at__isnull=False)
        for run in RunHeartbeat.silent(asked, for_=self.SILENT_FOR):
            logger.warning('runs: run %s went silent while ending; ending it', run.pk)
            self._runs.cancel(run, message=FORCED, stop_reason=RunStopReason.WORKER_LOST)
            take_down_ended_session.delay(str(run.pk))
            ended.append(str(run.pk))
        return ended

    def take_down(self, run_id: Any) -> None:
        """What a session stopped by `end_unheard` left: its work saved onto the branch, its sandbox swapped for a
        fresh one when that was asked, taken away otherwise."""
        run = TaskRun.objects.select_related(*RunSalvage.RELATED).get(pk=run_id)
        RunSalvage.save(run)
        subject = StepContext.subject(run)
        if RunSignals(run.pk).take_rebuild():
            self._runs.rebuild_sandbox(subject)
        else:
            self._runs.tear_down(subject)
