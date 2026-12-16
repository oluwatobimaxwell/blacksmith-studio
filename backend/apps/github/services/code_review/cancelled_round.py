"""`CancelledRound` — the pass somebody called off, written down.

A review that was asked for and then cancelled is part of the task's
history. Left unrecorded it reads as though the review was never
requested, and the next person to look at the task cannot tell the
difference between "nobody asked" and "somebody asked and changed
their mind".

No verdict, for the reason `ReviewResult.CANCELLED` gives: no code was
judged. The done gate refuses it exactly as it refuses `incomplete`.

It writes against the pull request's last known head. A cancel can
land before the pass ever opened the checkout, so there is no fresher
sha to be had — and pinning the round to the commit the PR was on is
what lets `apply_review_round` keep it from erasing a real verdict on
that same commit.
"""

from __future__ import annotations

import logging

from apps.github.models import ReviewResult
from apps.sprints.models import Task

__all__ = ['CancelledRound']

logger = logging.getLogger(__name__)

SUMMARY = 'This review was cancelled before it posted.'


class CancelledRound:
    def __init__(self, task: Task) -> None:
        self._task = task

    def record(self) -> None:
        """Best-effort. A round that cannot be written must not turn a
        cancellation into a failed task — the thing the reader asked
        for, that nothing is posted, has already happened."""
        from services.developer.review.rounds import RoundRecorder

        try:
            RoundRecorder(self._task.sprint.project).record(
                pr_number=self._task.github_pr_number,
                head_branch=self._task.github_branch or '',
                head_sha=self._head_sha(),
                result=ReviewResult.CANCELLED,
                summary=SUMMARY,
            )
        except Exception:
            logger.exception(
                'review: could not record the cancelled round on PR #%s',
                self._task.github_pr_number,
            )

    def _head_sha(self) -> str:
        """The commit the pull request is on, as we last saw it."""
        pull_request = self._task.linked_pull_request()
        return getattr(pull_request, 'head_sha', '') or ''
