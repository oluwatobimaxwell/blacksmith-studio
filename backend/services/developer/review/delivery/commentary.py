"""`TaskCommentary` — the review, mirrored into the task thread.

The apprentice spends their day in the task panel, not on GitHub.
Without this, Lars's review sits on the pull request and they have to
go somewhere else to discover anything happened at all.

Posted under the same author slug as every other thing Lars says on a
task, so the thread reads as one continuous person across "I refused
this transition", "I posted a review" and "I did not re-read it". The
slug is handed in rather than imported: this package reviews code and
has no business knowing what an agent is.

Best-effort by construction: the GitHub review is the artifact that
matters, and a failure here must never turn a posted review into an
error.
"""

from __future__ import annotations

import logging

from django.contrib.contenttypes.models import ContentType
from django.db import transaction

from apps.ai.team_duties import TeamDuties
from apps.comments.models import Comment
from apps.comments.agent_comments import AgentComments
from apps.sprints.models import Task

from services.developer.review.delivery.summary import ReviewSummary

__all__ = ['TaskCommentary']

logger = logging.getLogger(__name__)


class TaskCommentary:
    def __init__(self, task: Task) -> None:
        self._task = task

    @staticmethod
    def standstill_key(head_sha: str) -> str:
        """The dedupe key for "I did not re-read this". One
        definition, because the reviewer checks it before paying for
        the note and this posts it after."""
        return f'no-changes:{head_sha}'

    def already_said(self, key: str) -> bool:
        """Whether this note is already on the thread."""
        return (
            Comment.objects
            .filter(
                subject_type=ContentType.objects.get_for_model(Task),
                subject_id=self._task.id,
                author_agent_slug=TeamDuties.reviewer_slug(),
                body__contains=self.marker_html(key).strip(),
            )
            .exists()
        )

    def record_review(self, summary: ReviewSummary) -> Comment | None:
        return self._post(self.body(summary))

    def record_note(
        self, body: str, *, dedupe_key: str = '',
    ) -> Comment | None:
        """A Lars note on the task that is not a review.

        Chiefly "I did not re-read this, nothing has changed". Pressing
        the button four times on an unmoved branch is exactly the habit
        being corrected, so `dedupe_key` stops it producing four copies
        of Lars correcting it."""
        if dedupe_key and self.already_said(dedupe_key):
            logger.info(
                'review: already noted %s on task %s — not repeating it',
                dedupe_key, self._task.id,
            )
            return None
        return self._post(body, marker=dedupe_key)

    # ── pure ───────────────────────────────────────────────────────

    @staticmethod
    def body(summary: ReviewSummary) -> str:
        """Short, in Lars's voice, and linked so the inline notes are
        one click away."""
        parts = [
            f'Posted a review on [#{summary.pr_number}]'
            f'({summary.pr_url}). Requesting changes.'
            if summary.requested_changes else
            f'Reviewed [#{summary.pr_number}]({summary.pr_url}). '
            f'Nothing blocking.',
        ]
        if summary.summary:
            parts += ['', f'> {summary.summary}']
        counts = TaskCommentary.counts(summary)
        if counts:
            parts += ['', counts]
        return '\n'.join(parts)

    @staticmethod
    def counts(summary: ReviewSummary) -> str:
        parts = []
        if summary.inline_count:
            plural = 's' if summary.inline_count != 1 else ''
            parts.append(f'{summary.inline_count} inline note{plural}')
        if summary.summary_count:
            parts.append(
                f'{summary.summary_count} I could not anchor to a '
                f'specific line',
            )
        return ', '.join(parts).capitalize() + '.' if parts else ''

    @staticmethod
    def marker_html(key: str) -> str:
        """An HTML comment carrying the dedupe key — invisible in the
        rendered thread, and the same trick the bot uses to recognise
        its own posts on a pull request."""
        return f'\n\n<!-- blacksmith:{key} -->'

    # ── internals ──────────────────────────────────────────────────

    def _post(self, body: str, *, marker: str = '') -> Comment | None:
        try:
            with transaction.atomic():
                comment = AgentComments.post_on(
                    self._task, agent_slug=TeamDuties.reviewer_slug(),
                    body=body + (self.marker_html(marker) if marker else ''),
                )
        except Exception:
            logger.exception(
                'review: could not mirror to task %s', self._task.id,
            )
            return None
        logger.info(
            'review: mirrored to task %s as comment %s',
            self._task.id, comment.id,
        )
        return comment
