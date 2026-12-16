"""`ReviewOutcome` — one posted review, delivered everywhere it goes.

The fan-out lives here rather than in the reviewer because it is a
different job: the reviewer decides what is true about the change,
this decides who finds out. Each destination is independently
best-effort, and one of them failing must not cost the others.

Order is deliberate. The round is written first because it is the
durable record and the gates read it; the thread mirror and the
notification are both things a person reads later, and neither is
worth losing the record over.

The attention signal comes last and outside that transaction: it is an
observation about a person rather than about the change, and losing it
must not cost the verdict.

The stage an approval opens is written *with* the round rather than
after it. The verdict and the stage it puts the ticket into are one
fact, and a ticket sitting in review under an approving round is a
limbo the apprentice has no way out of.
"""

from __future__ import annotations

import logging

from django.db import transaction

from apps.sprints.models import Task

from services.developer.review.findings import Finding
from services.developer.review.rounds.recorder import RoundRecorder
from services.developer.review.verdict import Verdict
from services.developer.review.delivery.commentary import TaskCommentary
from services.developer.review.delivery.notifier import ReviewNotifier
from services.developer.review.delivery.summary import ReviewSummary

__all__ = ['ReviewOutcome']

logger = logging.getLogger(__name__)


class ReviewOutcome:
    def __init__(
        self,
        task: Task,
        *,
        recorder: RoundRecorder | None = None,
        commentary: TaskCommentary | None = None,
        notifier: ReviewNotifier | None = None,
    ) -> None:
        self._task = task
        self._recorder = recorder or RoundRecorder(task.sprint.project)
        self._commentary = commentary or TaskCommentary(task)
        self._notifier = notifier or ReviewNotifier(task)

    def reviewed(
        self,
        *,
        summary: ReviewSummary,
        findings: list[Finding],
        head_branch: str,
    ) -> None:
        """A review that posted."""
        with transaction.atomic():
            self._record(
                head_branch=head_branch,
                head_sha=summary.head_sha,
                result=summary.verdict,
                findings=findings,
                summary=summary.summary,
            )
            self._advance(summary.verdict)
        self._commentary.record_review(summary)
        self._comment_on_the_others(summary)
        self._notifier.notify_reviewed(summary)
        self._note_attention(summary)
        self._tell_chats()

    def unread(self, *, head_branch: str, head_sha: str) -> None:
        """A pass that never got to read the change.

        Recorded so the done gate sees that the last thing to happen on
        this commit was a review that did not finish, instead of
        reading an older commit's approval and letting the task
        close on it."""
        self._record(
            head_branch=head_branch, head_sha=head_sha,
            result=Verdict.UNREAD,
        )

    def standstill(
        self, *, pr_number: int, pr_url: str, head_sha: str, note: str,
    ) -> None:
        """A pass that was declined because the branch had not moved.

        No round: nothing read the code, and stamping a verdict on this
        commit would overwrite the real one from the pass that did."""
        self._commentary.record_note(
            note, dedupe_key=TaskCommentary.standstill_key(head_sha),
        )
        self._notifier.notify_no_changes(
            pr_number=pr_number, pr_url=pr_url,
            head_sha=head_sha, note=note,
        )

    # ── internals ──────────────────────────────────────────────────

    def _comment_on_the_others(self, summary: ReviewSummary) -> None:
        """The same review on every other open ticket the pull request carries, as a chat's carries all it worked: the
        verdict is theirs too. Lazily imported and best-effort, as `_tell_chats`."""
        from apps.sprints.services.tasks.pull_request_tickets import PullRequestTickets

        try:
            others = [ticket for ticket in PullRequestTickets.open_of(self._task) if ticket.pk != self._task.pk]
            for ticket in others:
                TaskCommentary(ticket).record_review(summary)
        except Exception:
            logger.exception('review: could not comment on the other tickets of ticket %s', self._task.pk)

    def _tell_chats(self) -> None:
        """The chats working the ticket in this pull request take a turn that tells their agent the review. Lazily
        imported, as `_advance` is: chats are the app's business. Best-effort, as every destination here."""
        from apps.sprints.services.chats.chat_review import ChatReview

        try:
            ChatReview().tell(self._task)
        except Exception:
            logger.exception('review: could not tell the chats working ticket %s', self._task.pk)

    def _note_attention(self, summary: ReviewSummary) -> None:
        """What this pass says about how closely the last one was
        read. Outside the transaction with the round: it is an
        observation about a person, and losing it must not cost the
        verdict."""
        from apps.github.signals import review_notes_unread

        if summary.unaddressed > 0:
            review_notes_unread.send_robust(
                self._task, unaddressed=summary.unaddressed, prior=summary.prior_findings,
            )

    def _advance(self, verdict: str) -> None:
        """Whatever the verdict opens next. Lazily imported: what a
        project does with an approval is the app's business, and this
        package is not one."""
        from apps.github.models import ReviewResult
        from apps.github.signals import pull_request_reviewed
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

        pull_request_reviewed.send_robust(self._task, verdict=verdict)
        # On to QA or design review, where the project runs them. Never raises: the review has posted.
        try:
            TaskStageRouter().after_review(self._task, approved=verdict == ReviewResult.APPROVED)
        except Exception:
            logger.exception('review: could not move ticket %s on after its review', self._task.pk)

    def _record(
        self,
        *,
        head_branch: str,
        head_sha: str,
        result: str,
        findings: list[Finding] | None = None,
        summary: str = '',
    ) -> None:
        try:
            self._recorder.record(
                pr_number=self._task.github_pr_number,
                head_branch=head_branch,
                head_sha=head_sha,
                result=result,
                findings=findings,
                summary=summary,
            )
        except Exception:
            logger.exception(
                'review: could not record the round for task %s',
                self._task.pk,
            )
