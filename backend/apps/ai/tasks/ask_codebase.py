"""Answer a question about a project's codebase, out of band.

Routed to the `codebase` queue because reading the repository first
makes it current, and `/workspace` is only writable on the
codebase-explorer container.

Out of band because the answer takes minutes. The message goes into
the thread before any work starts and is rewritten as the agent reads,
so the wait shows what is happening rather than nothing at all —
`CodebaseQuestionThread` owns that.
"""

from __future__ import annotations

import logging

from celery import shared_task

logger = logging.getLogger(__name__)


@shared_task(name='ai.codebase_question.run', queue='codebase')
def run_codebase_question(
    *,
    conversation_id: str,
    project_id: str,
    question: str,
    run_id: str = '',
    user_id: int | None = None,
) -> bool:
    """Read the codebase and answer, in the open.

    Returns whether an answer was found. A False still leaves a
    message — the person asked, and is owed a reply either way.
    """
    from services.developer import ProjectSandboxDev

    from apps.ai.services.codebase_question import CodebaseQuestionThread
    from apps.ai.tasks._handoff import HandoffTarget

    target = HandoffTarget.resolve(
        job='codebase question',
        conversation_id=conversation_id, project_id=project_id,
        run_id=run_id, user_id=user_id,
    )
    if target is None:
        return False

    thread = CodebaseQuestionThread(target.conversation, target.run)
    developer = ProjectSandboxDev(target.project, user=target.user)
    answered = False
    with thread.opened():
        done = thread.follow(developer.watch_find(question))
        answered = thread.close(done.get('text') if done else None)
    logger.info(
        'codebase question: answered=%s conversation=%s',
        answered, conversation_id,
    )
    return answered
