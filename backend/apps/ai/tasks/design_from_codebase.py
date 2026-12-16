"""Draw a view of a project's interface from its codebase, out of band.

Routed to the `codebase` queue for the reason `ask_codebase` is, and
out of band for the same reason: the run takes minutes, so the message
goes into the thread first and ends as the view — `CodebaseDesignThread`
owns that.
"""

from __future__ import annotations

import logging

from celery import shared_task

logger = logging.getLogger(__name__)


@shared_task(name='ai.codebase_design.run', queue='codebase')
def run_codebase_design(
    *,
    conversation_id: str,
    project_id: str,
    brief: str,
    run_id: str = '',
    user_id: int | None = None,
    sprint_id: str = '',
    task_id: str = '',
    revises: str = '',
) -> bool:
    """Read the frontend and draw, in the open.

    Returns whether a view was posted. A False still leaves a message:
    the person asked, and is owed a reply either way.
    """
    from services.developer import ProjectSandboxDev

    from apps.ai.services.codebase_design import CodebaseDesignJob, CodebaseDesignThread
    from apps.ai.tasks._handoff import HandoffTarget

    target = HandoffTarget.resolve(
        job='codebase design',
        conversation_id=conversation_id, project_id=project_id,
        run_id=run_id, user_id=user_id,
    )
    if target is None:
        return False

    thread = CodebaseDesignThread(target.conversation, target.run, brief=brief)
    posted = False
    with thread.opened():
        posted = CodebaseDesignJob(
            ProjectSandboxDev(target.project, user=target.user),
            thread,
            brief=brief,
            sprint_id=sprint_id,
            task_id=task_id,
            revises=revises,
        ).run()
    logger.info(
        'codebase design: posted=%s conversation=%s', posted, conversation_id,
    )
    return posted
