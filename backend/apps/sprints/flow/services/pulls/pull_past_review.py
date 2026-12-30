"""`PullPastReview` — out of Review once its review and CI passed on the latest commit: into Test, or into Deploy with
nothing to test."""

from __future__ import annotations

from apps.sprints.flow.services.pulls.pull_past_check import PullPastCheck
from apps.sprints.models import Task, TaskStatus


class PullPastReview(PullPastCheck):
    source = TaskStatus.REVIEW

    def __init__(self, target: str) -> None:
        self.target = target

    def passed_to(self, task: Task) -> str | None:
        return self.route().past_review(task)
