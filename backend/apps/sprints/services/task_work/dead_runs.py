"""`DeadRuns` — runs whose worker died, caught and carried on."""

from __future__ import annotations

import logging
from datetime import timedelta
from typing import Any


from apps.sprints.models import TaskRun, TaskRunState
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.task_work.run_heartbeat import RunHeartbeat
from apps.sprints.services.task_work.run_salvage import RunSalvage
from apps.sprints.services.task_work.step_context import StepContext

__all__ = ['DeadRuns']

logger = logging.getLogger(__name__)

CARRYING_ON = 'The session stopped responding, so a new one is carrying on from where it got to.'
STOPPED = 'The session stopped responding again, so it has stopped here. Start it again from the ticket.'


class DeadRuns:
    """A run says it is running, but its worker's heartbeat has stopped: the
    worker died (a restart, a deploy, a crash) and took the run's session
    with it, and nothing else will ever end it.

    The sweep only marks each one ended, which is quick and needs no
    sandbox, so a second sweep never finds it again. Carrying it on reaches
    into its sandbox and runs on the codebase worker: the unsaved work is
    taken back onto the branch first, then a new run of the same step
    carries on in the container it freed. Once: a run that is itself
    carrying on is not carried on again, and the owner is told to start it.
    """

    #: Several missed heartbeats (`RunHeartbeat.EVERY`), so a slow write is
    #: never taken for a dead worker.
    SILENT_FOR = timedelta(minutes=10)

    def __init__(self, runs: TaskRunService | None = None) -> None:
        self._runs = runs or TaskRunService()

    def sweep(self) -> list[str]:
        """Mark every dead run ended, and send each to be carried on; a run that was ending is ended instead."""
        from apps.sprints.tasks import carry_on_dead_run
        from apps.sprints.services.task_work.session_ending import SessionEnding

        ended = SessionEnding(self._runs).end_unheard()
        for run in self._silent():
            ended.append(str(run.pk))
            again = run.continues_id is None
            logger.warning('runs: run %s went silent; %s', run.pk, 'carrying it on' if again else 'stopping')
            self._runs.mark(run, TaskRunState.FAILED, message=CARRYING_ON if again else STOPPED)
            carry_on_dead_run.delay(str(run.pk))
        return ended

    def carry_on(self, run_id: Any) -> TaskRun | None:
        """Take back what the dead run left in its sandbox, then carry it on
        when it may be. Answers the run carrying on, or None."""
        run = TaskRun.objects.select_related(*RunSalvage.RELATED).get(pk=run_id)
        RunSalvage.save(run)
        if run.continues_id is not None:
            return None
        return self._runs.queue(
            StepContext.subject(run), run.kind, agent_slug=run.agent_slug, continues=run,
        )

    def _silent(self):
        # A run asked to end is never carried on: `SessionEnding` ends it.
        return RunHeartbeat.silent(
            TaskRun.objects.filter(state=TaskRunState.RUNNING, end_asked_at__isnull=True), for_=self.SILENT_FOR,
        )
