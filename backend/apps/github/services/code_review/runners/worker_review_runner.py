"""`WorkerReviewRunner` — the review read on the codebase worker, the only container that can write `/workspace`, with
a checkout or a sandbox of its own. Imported lazily: `apps.github` must not take a module-level dependency on
`apps.ai`, which imports back into sprints and github."""

from __future__ import annotations

import logging

from apps.github.models.enums import ReviewRunsIn
from apps.github.services.code_review.runners.review_runner import ReviewRunner

__all__ = ['WorkerReviewRunner']

logger = logging.getLogger(__name__)


class WorkerReviewRunner(ReviewRunner):
    runs_in = ReviewRunsIn.WORKER

    def _queue(self, task_id: str) -> None:
        from apps.ai.tasks.review_pr import run_task_pr_review

        run_task_pr_review.delay(task_id=task_id)
        logger.info('review: queued a review of task %s on the worker', task_id)
