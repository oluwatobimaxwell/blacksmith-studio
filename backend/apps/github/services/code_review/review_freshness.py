"""`ReviewFreshness` — whether the code review's approval is of the pull request as it stands.

An approval is of the commit it read. Pushed to since, the change is not the one approved: accepting and merging wait
for another review, and the push starts it.
"""

from __future__ import annotations

import logging
from typing import Any

from apps.github.models import ReviewResult

from apps.github.services.code_review.dispatch import ReviewDispatch
from apps.github.services.code_review.review_plan import ReviewPlan

__all__ = ['ReviewFreshness']

logger = logging.getLogger(__name__)


class ReviewFreshness:
    @staticmethod
    def is_stale(task: Any, *, latest: Any = None, pr: Any = None) -> bool:
        """Approved, on a commit other than the pull request's head now, on a plan with code review. `latest` (the
        latest review round) and `pr` when the caller has them read already."""
        latest = latest or task.latest_review_round()
        if latest is None or latest.result != ReviewResult.APPROVED:
            return False
        pr = pr or task.linked_pull_request()
        if pr is None or not pr.head_sha or latest.commit_sha == pr.head_sha:
            return False
        return ReviewPlan.allows(task)

    @classmethod
    def review_again_if_stale(cls, task: Any, pr: Any) -> bool:
        """`pr` was pushed to: review the new commits when they follow an approval, so the ticket does not wait on
        someone asking. Not on a closed ticket. Answers whether a review was queued."""
        from apps.sprints.models import TaskStatus

        if task is None or task.status == TaskStatus.DONE or not cls.is_stale(task, pr=pr):
            return False
        ReviewDispatch.review(task, on_commit=True)
        logger.info('review freshness: %s was pushed to after approval, reviewing again', task.pk)
        return True
