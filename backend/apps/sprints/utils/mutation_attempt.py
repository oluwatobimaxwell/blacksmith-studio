"""`MutationAttempt` — a change to a ticket's work, answered as a 400 with its reason when it is refused."""

from __future__ import annotations

from typing import Callable, TypeVar

from rest_framework.exceptions import ValidationError

__all__ = ['MutationAttempt']

T = TypeVar('T')


class MutationAttempt:
    @staticmethod
    def run(change: Callable[[], T]) -> T:
        from apps.sprints.services import TaskMutationError

        try:
            return change()
        except TaskMutationError as exc:
            raise ValidationError(exc.detail()) from exc
