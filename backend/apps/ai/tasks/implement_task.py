"""Write a ticket, as the teammate who was put on it.

Routed to the `codebase` queue: the run reads the repository and
writes into `/workspace`, which only the codebase-explorer container
can do.

Out of band because it takes minutes. The message goes into the
ticket's thread before any work starts and is rewritten as the agent
reads and writes, so the wait shows what is happening rather than
nothing at all — `ImplementationThread` owns that half, exactly as
`CodebaseQuestionThread` does for a question.
"""

from __future__ import annotations

import logging

from celery import shared_task
from celery.exceptions import MaxRetriesExceededError

logger = logging.getLogger(__name__)


#: How long to wait when the node is full, and how many times. A
#: machine coming free wakes the longest-waiting run on its own (see
#: `RunWaker`), so this is the fallback for a wake that was missed.
#: Five at twenty minutes is an hour and forty — past that the node is
#: not busy, it is stuck, and a run queued forever is worse than one
#: that says so.
AT_CAPACITY_DELAY_SECONDS = 1200
AT_CAPACITY_MAX_RETRIES = 5


@shared_task(
    bind=True,
    name='ai.task_implementation.run',
    queue='codebase',
    max_retries=AT_CAPACITY_MAX_RETRIES,
    # A chat session answers message after message until it has waited
    # an hour with nothing said, each reply bounded by the sidecar.
    # Four hours is the longest one session may hold a worker and a machine.
    soft_time_limit=4 * 3_600,
    time_limit=4 * 3_600 + 120,
)
def run_task_implementation(self, *, run_id: str, attempt: str = '') -> dict:
    """Run one step of a ticket's work flow: writing it, opening its
    pull request, or fixing it.

    Everything the caller needs to know afterwards is on the run row,
    so this answers with a summary rather than raising: a Celery
    traceback is not a thing the person watching the thread can act
    on. A step that found no machine free is asked again, and given up
    on once the node has been full for longer than it should be.
    """
    from apps.sprints.services import TaskRunService

    service = TaskRunService()
    try:
        run = service.load(run_id)
        if run is None:
            logger.warning('implementation: no run %s', run_id)
            return {'ok': False, 'reason': 'no_run'}
        if run.attempt != attempt:
            # A machine came free and woke this run on a newer line of
            # tries. That line has it; this one ends here.
            logger.info('implementation: run %s was woken elsewhere', run_id)
            return {'ok': False, 'reason': 'superseded'}
        result = service.execute(run)
    except Exception:  # noqa: BLE001 — a run left queued by a raise would wait forever
        logger.exception('implementation: run %s could not start', run_id)
        try:
            service.fail_to_start(run_id)
        except Exception:  # noqa: BLE001 — the sweep for unheard runs ends it later
            logger.exception('implementation: run %s could not be marked failed', run_id)
        return {'ok': False, 'reason': 'error'}

    if not result['busy']:
        return result
    try:
        raise self.retry(countdown=AT_CAPACITY_DELAY_SECONDS)
    except MaxRetriesExceededError:
        service.give_up(run, 'No machine came free to run this. Try again in a while.')
        return {**result, 'busy': False}
