"""`ReviewDispatch` — the one place a review or a reply is queued.

Both passes run on the codebase-explorer container, which is the only
one that can write `/workspace`, so neither can be called inline from
a request or a webhook. Everything that wants one queues it here.

Imported lazily inside the methods on purpose: `apps.github` must not
take a module-level dependency on `apps.ai`, which imports back into
sprints and github. The lazy import is what keeps that cycle from
existing at all.
"""

from __future__ import annotations

import logging
from functools import partial

from django.db import transaction

from apps.sprints.models import Task

from apps.github.services.code_review.review_plan import ReviewPlan

__all__ = ['ReviewDispatch']

logger = logging.getLogger(__name__)


class ReviewDispatch:
    @staticmethod
    def review(task: Task, *, on_commit: bool = False) -> None:
        """Queue a review of the pull request `task` produced.

        `on_commit` for callers inside a transaction that has not
        committed yet — the worker would otherwise read a row that is
        not there. Refused with the 402 when the workspace's plan has no
        code review."""
        from apps.ai.tasks.review_pr import run_task_pr_review

        ReviewPlan.require(task)

        task_id = str(task.pk)
        queue = partial(run_task_pr_review.delay, task_id=task_id)
        if on_commit:
            transaction.on_commit(queue)
        else:
            queue()
        logger.info('review dispatch: queued a review of task %s', task_id)

    @staticmethod
    def reply(task: Task) -> None:
        """Queue a reply to whatever was just said on the thread. Nobody
        is waiting on a webhook, so a plan without code review just
        doesn't answer."""
        from apps.ai.tasks.reply_pr import run_task_pr_reply

        if not ReviewPlan.allows(task):
            logger.info('review dispatch: no reply on task %s, the plan has no code review', task.pk)
            return
        task_id = str(task.pk)
        run_task_pr_reply.delay(task_id=task_id)
        logger.info('review dispatch: queued a reply on task %s', task_id)
