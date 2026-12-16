"""`TaskDependencyQuerySet` — a sprint's links, as the studio reads them."""

from __future__ import annotations

from typing import Any

from django.db import models

__all__ = ['TaskDependencyQuerySet']


class TaskDependencyQuerySet(models.QuerySet):
    def edges_for(self, sprint: Any) -> list[tuple[str, str]]:
        """`(first, then)` for every link on the sprint, oldest first: `then`
        needs `first` done."""
        return [
            (str(first), str(then))
            for first, then in self.filter(task__sprint=sprint).order_by('created_at').values_list('depends_on_id', 'task_id')
        ]
