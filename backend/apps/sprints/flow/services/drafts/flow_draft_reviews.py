"""`FlowDraftReviews` — an automatic stage's review of a ticket's intent or spec, as its review action runs: the
reviewer approves the draft, asks the planner for changes a few times at most, or hands the ticket back to its owner.
While no review runs, no agent approves a draft."""

from __future__ import annotations

from django.db import transaction

from apps.sprints.models import (
    FlowActionRun,
    FlowActionRunStatus,
    FlowDraftReview,
    FlowDraftReviewState,
    FlowRole,
    Task,
)
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.exceptions import TaskMutationError


class FlowDraftReviews:
    #: How many times the reviewer may ask the planner for changes before it hands the ticket back.
    MOST_ROUNDS = 3

    @staticmethod
    def of(task: Task, part: str) -> FlowDraftReview | None:
        """The review of `part` running on the ticket, or None."""
        return (
            FlowDraftReview.objects.filter(run__task=task, run__status=FlowActionRunStatus.RUNNING, part=part)
            .select_related('run')
            .order_by('-created_at')
            .first()
        )

    @staticmethod
    def open(task: Task, part: str, action: str) -> FlowDraftReview:
        """The review the ticket's running `action` holds, started with it."""
        run = FlowActionRun.objects.filter(task=task, action=action, status=FlowActionRunStatus.RUNNING).latest(
            'created_at'
        )
        review, _ = FlowDraftReview.objects.get_or_create(run=run, defaults={'part': part})
        return review

    @staticmethod
    def move(review: FlowDraftReview, state: str) -> None:
        review.state = state
        review.save(update_fields=['state', 'updated_at'])

    @classmethod
    def require_reviewing(cls, actor: ActorContext, task: Task, part: str) -> FlowDraftReview | None:
        """An agent approves a draft, or asks for changes to it, only as its stage's reviewer, in the reviewer's own
        turn that Flow's review waits on, while the stage is automatic: the review it reads. Read under the ticket's
        lock. A person always may, and gets None."""
        from apps.sprints.flow.services.flow_entry import FlowEntry
        from apps.sprints.flow.services.stage_grant import StageGrant

        if not actor.agent_slug:
            return None
        FlowEntry.lock(task)
        review = cls.of(task, part)
        refused = StageGrant.refusal(actor.turn, FlowRole.REVIEWER, task)
        if review is None or review.state != FlowDraftReviewState.REVIEWING or refused is not None:
            raise TaskMutationError(
                'Only a person approves this. An agent approves a draft only as the reviewer of an automatic stage, '
                'in its own turn.'
            )
        return review

    @classmethod
    @transaction.atomic
    def ask_changes(cls, *, actor: ActorContext, task: Task, part: str, note: str) -> FlowDraftReview:
        """The reviewer asks the planner to change the draft, saying what is missing."""
        note = note.strip()
        review = cls.require_reviewing(actor, task, part) or cls.of(task, part)
        if review is None or not note:
            raise TaskMutationError('Ask for changes while reviewing the draft, saying what is missing.')
        if review.rounds >= cls.MOST_ROUNDS:
            raise TaskMutationError(
                f'The planner was asked for changes {review.rounds} times already. Hand the ticket back to its owner '
                'with `hand_ticket_back`, saying what is still missing.'
            )
        review.state, review.note, review.rounds = FlowDraftReviewState.CHANGES_ASKED, note, review.rounds + 1
        review.save(update_fields=['state', 'note', 'rounds', 'updated_at'])
        return review

    @classmethod
    def redrafted(cls, task: Task, part: str) -> None:
        """The planner saved the draft: rewritten, if it was asked to."""
        review = cls.of(task, part)
        if review is not None and review.state == FlowDraftReviewState.REDRAFTING:
            cls.move(review, FlowDraftReviewState.REDRAFTED)
