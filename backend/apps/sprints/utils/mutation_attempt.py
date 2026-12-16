"""`MutationAttempt` — a change to a ticket's work, answered as a 400 with its reason when it is refused."""

from __future__ import annotations

from typing import Callable

from rest_framework.exceptions import ValidationError

__all__ = ['MutationAttempt']


class MutationAttempt:
    @staticmethod
    def run(change: Callable[[], object]) -> None:
        from apps.sprints.services import TaskMutationError

        try:
            change()
        except TaskMutationError as exc:
            raise ValidationError({'detail': str(exc)}) from exc
