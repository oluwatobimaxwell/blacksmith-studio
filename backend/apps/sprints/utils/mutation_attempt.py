"""`MutationAttempt` — a change to a ticket's work, answered with its reason and status when it is refused."""

from __future__ import annotations

from typing import Callable, TypeVar

from apps.sprints.utils.task_refused import TaskRefused

__all__ = ['MutationAttempt']

T = TypeVar('T')


class MutationAttempt:
    @staticmethod
    def run(change: Callable[[], T]) -> T:
        from apps.sprints.services import TaskMutationError

        try:
            return change()
        except TaskMutationError as exc:
            raise TaskRefused(exc) from exc
