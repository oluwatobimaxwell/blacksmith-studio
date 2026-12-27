"""`ReviewEntryGate` — a ticket enters review (In review on sprints, Review on Flow) only with something to review."""

from __future__ import annotations

from apps.sprints.models import Task


class ReviewEntryGate:
    @staticmethod
    def check(task: Task) -> None:
        """A plan without code review has nobody to hand the ticket to, which the 402 says, before anything else. Then
        `InReviewGate` raises `InReviewGateError` (a `TaskMutationError`) and posts the reviewer's comment saying
        what is missing. Lazy import: apps.github already imports from sprints."""
        from apps.github.services.code_review import InReviewGate, ReviewPlan

        ReviewPlan.require(task)
        InReviewGate().check(task)
