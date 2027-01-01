"""`ReviewRunners` — the runner for where this install's reviewer reads, as `CODE_REVIEW_RUNS_IN` says."""

from __future__ import annotations

from typing import ClassVar

from django.conf import settings

from apps.github.models.enums import ReviewRunsIn
from apps.github.services.code_review.runners.chat_review_runner import ChatReviewRunner
from apps.github.services.code_review.runners.review_runner import ReviewRunner
from apps.github.services.code_review.runners.worker_review_runner import WorkerReviewRunner

__all__ = ['ReviewRunners']


class ReviewRunners:
    _BY_PLACE: ClassVar[dict[str, type[ReviewRunner]]] = {
        runner.runs_in: runner for runner in (ChatReviewRunner, WorkerReviewRunner)
    }

    @staticmethod
    def runs_in() -> str:
        """Where the reviewer reads on this install: a `ReviewRunsIn`."""
        return settings.CODE_REVIEW_RUNS_IN

    @classmethod
    def in_chat(cls) -> bool:
        return cls.runs_in() == ReviewRunsIn.CHAT

    @classmethod
    def current(cls) -> ReviewRunner:
        return cls._BY_PLACE[cls.runs_in()]()
