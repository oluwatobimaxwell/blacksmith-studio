"""`ReviewNotifier` — tell the person whose work it is.

A review already lands in three places and every one of them waits to
be found: a comment on GitHub, a mirror in the task thread, a chip on
the board. An apprentice who pushed and closed the tab hears nothing.
The ordinary `TASK_COMMENT_POSTED` signal does not cover it either —
it deliberately skips agent-authored comments, and the mirror is
authored by Lars.

Both events matter, and the second one more than it looks. A round
that was skipped is the one they are most likely to be waiting on:
they pressed a button and by every signal available to them it worked.

Best-effort, like everything else in here. The review is the artifact;
a notification failure must not change it.
"""

from __future__ import annotations

import logging

from apps.sprints.models import Task

from services.developer.review.delivery.summary import ReviewSummary

__all__ = ['ReviewNotifier']

logger = logging.getLogger(__name__)


class ReviewNotifier:
    def __init__(self, task: Task) -> None:
        self._task = task

    def notify_reviewed(self, summary: ReviewSummary) -> None:
        """One per round. A re-review after a push is a new sha and so
        a new notification; a duplicate for the same round is swallowed
        by the dispatcher's uniqueness on (user, event, subject)."""
        self._dispatch(
            event_name='PR_REVIEW_COMPLETED',
            subject_suffix=summary.head_sha,
            context={
                'pr_number': summary.pr_number,
                'pr_url': summary.pr_url,
                'verdict': summary.verdict,
                'findings_total': summary.findings_total,
                'summary': summary.summary,
            },
        )

    def notify_no_changes(
        self, *, pr_number: int, pr_url: str, head_sha: str, note: str,
    ) -> None:
        """Deduped on the commit rather than the round, so pressing
        the button repeatedly on an unmoved branch mails them once."""
        self._dispatch(
            event_name='PR_REVIEW_NO_CHANGES',
            subject_suffix=f'{head_sha}:no-changes',
            context={
                'pr_number': pr_number,
                'pr_url': pr_url,
                'commit_sha': head_sha,
                'note': note,
            },
        )

    # ── internals ──────────────────────────────────────────────────

    def _dispatch(
        self, *, event_name: str, subject_suffix: str, context: dict,
    ) -> None:
        try:
            from apps.notifications.enums import NotificationEvent
            from apps.notifications.handlers.tasks.helpers import task_owner
            from apps.notifications.services import NotificationDispatcher
            from apps.notifications.utils import project_notification_context

            recipient = task_owner(self._task)
            if recipient is None:
                logger.info(
                    'review: task %s has no human owner — nobody to '
                    'tell', self._task.pk,
                )
                return
            NotificationDispatcher().dispatch(
                user=recipient,
                event=getattr(NotificationEvent, event_name),
                subject_id=f'{self._task.pk}:{subject_suffix}',
                context=project_notification_context(
                    self._task.sprint.project,
                    task_id=str(self._task.pk),
                    sprint_id=str(self._task.sprint_id),
                    **context,
                ),
            )
        except Exception:
            # Loud rather than silent: a worker holding a stale module
            # once dropped every notification with nothing in the log
            # to say so, and that cost real debugging.
            logger.exception(
                'review: %s dispatch failed for task %s',
                event_name, self._task.pk,
            )
