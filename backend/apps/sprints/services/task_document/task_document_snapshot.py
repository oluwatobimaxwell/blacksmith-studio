"""`TaskDocumentSnapshot` — a task as its document opens it."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime

from django.utils import timezone

from apps.sprints.models import Sprint, Task

__all__ = ['TaskDocumentSnapshot']


@dataclass(frozen=True)
class TaskDocumentSnapshot:
    sprint: Sprint
    task: Task | None
    saved_at: datetime
    others: list[Task]

    @classmethod
    def of(cls, sprint: Sprint, task: Task | None = None) -> 'TaskDocumentSnapshot':
        """A new task has no save yet: it counts from now, so the EM's earlier writes in its thread stay out."""
        others = sprint.ordered_tasks()
        if task is not None:
            others = others.exclude(pk=task.pk)
        return cls(
            sprint=sprint, task=task, saved_at=task.updated_at if task is not None else timezone.now(), others=list(others),
        )
