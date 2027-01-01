"""`ChatReviewRunner` — the reviewer takes a turn in the ticket's own chat, reading the code pushed from it: a job
(`review_in_chat`) asks it there, waiting out another agent's turn first. Imported lazily: chats are the sprints app's
business."""

from __future__ import annotations

from apps.github.models.enums import ReviewRunsIn
from apps.github.services.code_review.runners.review_runner import ReviewRunner

__all__ = ['ChatReviewRunner']


class ChatReviewRunner(ReviewRunner):
    runs_in = ReviewRunsIn.CHAT

    def _queue(self, task_id: str) -> None:
        from apps.sprints.tasks import review_in_chat

        review_in_chat.delay(task_id)
