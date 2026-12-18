"""`DoneGate` — has this actually been accepted?

Refuses the `DONE` transition unless one of two things is true: the
linked pull request carries a review round Lars marked approved, or
the task has no pull request and the apprentice has written what they
did. Everything else — a pending round, an incomplete one, a review
that asked for changes — is work that has not been accepted yet.

`incomplete` blocking is the point of recording a round for a pass
that failed. Without it a review that fell over would leave an older
commit's approval as the latest word, and the task would close on it.
"""

from __future__ import annotations

import logging
from typing import ClassVar

from apps.github.models import ReviewResult
from apps.sprints.models import Task
from apps.sprints.services import TaskMutationError

from apps.github.services.code_review.gates.base import Gate

__all__ = ['DoneGate', 'DoneGateError']

logger = logging.getLogger('apps.github.code_review.gates')


class DoneGateError(TaskMutationError):
    """Raised when a `DONE` transition is refused. Carries a
    machine-readable `reason` the frontend dispatches on:

      - `awaiting_review`           — PR linked, no round posted yet
      - `changes_requested`         — PR linked, reviewer wants changes
      - `review_in_flight`          — PR linked, review still running
      - `review_incomplete`         — PR linked, reviewer couldn't
                                      finish the pass (our failure)
      - `completion_note_required`  — no PR linked and no note provided
      - `review_stale`              — approved, but pushed to since
    """

    def __init__(self, message: str, *, reason: str) -> None:
        super().__init__(message)
        self.reason = reason

    def detail(self) -> dict[str, str]:
        return {**super().detail(), 'reason': self.reason}


class DoneGate(Gate):
    """Refuses moving a task to `DONE` unless one of two paths is met:

      1. A linked PR exists AND its latest `ReviewRound` result is
         `APPROVED` (the reviewer read it and stamped it clean).
         `INCOMPLETE` is refused, not waved through: it means the
         review never happened, which is not the same as clean.
      2. No PR is linked AND the user supplied a non-empty
         `completion_note` explaining what they did to complete the
         task (docs edit, config, discovery, etc.).

    A PR-linked task without approval posts a Lars comment explaining
    what's missing — same UX language as `InReviewGate`. The no-PR
    path skips the Lars comment and raises `DoneGateError` with
    `reason='completion_note_required'` so the frontend can prompt
    the user directly.
    """

    NAME: ClassVar[str] = 'done_gate'

    def _error(self, *, body: str, reason: str) -> Exception:
        return DoneGateError(body, reason=reason)

    def check(self, task: Task, *, completion_note: str = '') -> None:
        has_pr = bool(task.github_pr_number)
        note = (completion_note or '').strip()

        if not has_pr:
            if not note:
                raise DoneGateError(
                    "This task has no PR linked. To close it out, add "
                    "a short note explaining what you did to complete "
                    "the work.",
                    reason='completion_note_required',
                )
            # No PR + note → allowed. The service layer stamps the
            # note on the task; nothing more to check here.
            return

        # Nobody reviews on a plan without code review, so there is no
        # approval to wait for: the PR closes the ticket as it stands.
        from apps.github.services.code_review.review_plan import ReviewPlan

        if not ReviewPlan.allows(task):
            return

        latest = task.latest_review_round()
        if latest is None:
            self.refuse(
                task,
                body=(
                    "This task hasn't been reviewed yet. Move it to "
                    "**In Review** first so I can look at PR "
                    f"#{task.github_pr_number} — I'll leave it in "
                    "Done-able shape once it's clean."
                ),
                reason='awaiting_review',
            )

        if latest.result == ReviewResult.CHANGES_REQUESTED:
            self.refuse(
                task,
                body=(
                    "I asked for changes on PR "
                    f"#{task.github_pr_number} — the task can't move "
                    "to Done until those are addressed and I've had "
                    "another look. Push the fixes, then move this "
                    "back to **In Review**."
                ),
                reason='changes_requested',
            )

        if latest.result == ReviewResult.INCOMPLETE:
            self.refuse(
                task,
                body=(
                    "I didn't manage to get through PR "
                    f"#{task.github_pr_number} — that was my end, not "
                    "anything you did. It hasn't actually been reviewed "
                    "yet, so I can't let it close. Re-request review "
                    "from me and I'll take another run at it."
                ),
                reason='review_incomplete',
            )

        if latest.result == ReviewResult.PENDING:
            self.refuse(
                task,
                body=(
                    "My review of PR "
                    f"#{task.github_pr_number} is still in flight. "
                    "Give it a moment — the task will be ready to "
                    "close once I've finished."
                ),
                reason='review_in_flight',
            )

        if latest.result == ReviewResult.CANCELLED:
            self.refuse(
                task,
                body=(
                    "My review of PR "
                    f"#{task.github_pr_number} was cancelled before it "
                    "finished, so nothing has actually been looked at. "
                    "Re-request review from me when you're ready and "
                    "I'll take a proper run at it."
                ),
                reason='review_cancelled',
            )

        # An approval is of the commit it read. Pushed to since, the pull request is not what was approved: a push
        # starts another review, and until it passes the ticket stays open.
        from apps.github.services.code_review.review_freshness import ReviewFreshness

        if ReviewFreshness.is_stale(task, latest=latest):
            self.refuse(
                task,
                body=(
                    f"PR #{task.github_pr_number} has changed since I approved it, so I need to look at the new "
                    "commits before it can close. I start on them when they're pushed; re-request review from me "
                    "if I haven't."
                ),
                reason='review_stale',
            )

        # Everything above refuses one result and explains it in Lars's
        # own words. This refuses everything else, and it is the reason
        # the list above is safe to add to: the gate used to be a pure
        # deny-list, so a result nobody had written a branch for fell
        # through and opened Done. `cancelled` did exactly that the day
        # it was added.
        if latest.result != ReviewResult.APPROVED:
            self.refuse(
                task,
                body=(
                    f"PR #{task.github_pr_number} hasn't been approved, "
                    "so I can't let this close yet. Move it back to "
                    "**In Review** and I'll take a look."
                ),
                reason='not_approved',
            )

