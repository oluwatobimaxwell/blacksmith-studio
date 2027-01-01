"""`ReviewRunners` — the runner for where a ticket's reviewer reads, as `CODE_REVIEW_RUNS_IN` says for its project's
mode."""

from __future__ import annotations

from typing import TYPE_CHECKING, ClassVar

from django.conf import settings

from apps.github.models.enums import ReviewRunsIn
from apps.github.services.code_review.runners.chat_review_runner import ChatReviewRunner
from apps.github.services.code_review.runners.review_runner import ReviewRunner
from apps.github.services.code_review.runners.worker_review_runner import WorkerReviewRunner

if TYPE_CHECKING:
    from apps.sprints.models import Task

__all__ = ['ReviewRunners']


class ReviewRunners:
    _BY_PLACE: ClassVar[dict[str, type[ReviewRunner]]] = {
        runner.runs_in: runner for runner in (ChatReviewRunner, WorkerReviewRunner)
    }

    @staticmethod
    def runs_in(task: Task) -> str:
        """Where the reviewer reads `task`'s pull request: a `ReviewRunsIn`, by its project's mode. One backend serves
        both a learner's project and a team's, so the place is the project's, not the install's."""
        return settings.CODE_REVIEW_RUNS_IN[task.sprint.project.mode]

    @classmethod
    def in_chat(cls, task: Task) -> bool:
        return cls.runs_in(task) == ReviewRunsIn.CHAT

    @classmethod
    def current(cls, task: Task) -> ReviewRunner:
        return cls._BY_PLACE[cls.runs_in(task)]()
