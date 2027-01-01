"""`ReviewRunner` — how a review of a ticket's pull request is started, once `ReviewDispatch` has let it be asked for:
a background job, sent once the asker's transaction commits when it is inside one."""

from __future__ import annotations

from abc import ABC, abstractmethod
from functools import partial
from typing import TYPE_CHECKING, ClassVar

from django.db import transaction

if TYPE_CHECKING:
    from apps.sprints.models import Task

__all__ = ['ReviewRunner']


class ReviewRunner(ABC):
    #: The `ReviewRunsIn` this runner is for.
    runs_in: ClassVar[str]

    def review(self, task: Task, *, on_commit: bool) -> None:
        """Start the review of `task`'s pull request. `on_commit` for a caller inside a transaction not committed yet,
        whose rows the job would otherwise not find; sent robustly then, so a job that cannot be sent fails no request."""
        queue = partial(self._queue, str(task.pk))
        if on_commit:
            transaction.on_commit(queue, robust=True)
        else:
            queue()

    @abstractmethod
    def _queue(self, task_id: str) -> None:
        """Send the job that reviews the ticket."""
