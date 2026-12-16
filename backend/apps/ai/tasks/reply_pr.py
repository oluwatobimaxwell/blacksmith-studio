"""Answer the apprentice on a pull request thread, as Lars.

Routed to its own `reply` queue rather than sharing `codebase` with
reviews and studies. A reply is a chat message in every way that
matters to the person waiting for it, and a review is minutes of
reading; behind one queue the message arrives when the reading
finishes, which is the wrong shape entirely. Same container, because
this needs the same checkout — its own worker, so the two never
contend.

No banner, no round, no verdict. Somebody said something and is owed
an answer.
"""

from __future__ import annotations

import logging

from celery import shared_task

logger = logging.getLogger(__name__)


@shared_task(name='ai.task_pr_reply.run', queue='reply')
def run_task_pr_reply(*, task_id: str) -> dict:
    """Read the thread, and answer the last thing said on it.

    Returns whether anything was posted. Nothing posted is the
    ordinary outcome for a thread whose last word is already ours, or
    one Lars has nothing to add to — silence beats filling the space.
    """
    from apps.github.services.code_review import ReviewTarget
    from services.developer import ProjectSandboxDev

    from apps.ai.team_duties import TeamDuties
    from apps.ai.agent_registry import agent_registry

    task = ReviewTarget.for_task(task_id)
    if task is None:
        return {'ok': False, 'reason': 'no_task_with_pull_request'}

    try:
        body = ProjectSandboxDev(task.sprint.project).reply(
            task, persona=agent_registry.get(TeamDuties.reviewer_slug()).persona.to_review_header(),
        )
    except Exception as exc:
        # The responder answers rather than raises, so anything here
        # is the sandbox — a checkout that could not be made current.
        logger.exception(
            'pr reply: could not run for task %s', task.pk,
        )
        return {'ok': False, 'reason': type(exc).__name__}

    logger.info(
        'pr reply: %s on task %s',
        'posted' if body else 'nothing to say', task.pk,
    )
    return {'ok': True, 'posted': bool(body)}
