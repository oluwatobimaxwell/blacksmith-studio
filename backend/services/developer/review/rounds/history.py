"""`RoundHistory` — what the last pass over this pull request said.

Two callers want the same row for different reasons: the standstill
check, which compares its commit against the current head, and the
prior-review composer, which wants the findings it carries.

Delegates to `Task.latest_review_round` rather than querying, because
a third caller — the done gate — reads it that way, and "the last
round" has to mean the same thing to the reviewer and to the gate that
decides whether the task may close. `TaskLinkage` owns the rule, and
it is deliberately two paths: the branch-code FK as well as the
explicit `github_pr_number`. Matching on the number alone is the older
spelling, and the reason the gate used to refuse tasks that had
already been reviewed.
"""

from __future__ import annotations

from typing import Any

from apps.sprints.models import Task

__all__ = ['RoundHistory']


class RoundHistory:
    def __init__(self, task: Task) -> None:
        self._task = task

    def latest(self) -> Any | None:
        """The most recent round on the pull request this task owns,
        or `None` when nothing has reviewed it yet."""
        return self._task.latest_review_round()
