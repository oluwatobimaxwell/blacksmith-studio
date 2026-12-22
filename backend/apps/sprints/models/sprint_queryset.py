"""`SprintQuerySet` — the questions every sprint query asks."""

from __future__ import annotations

from django.db import models

__all__ = ['SprintQuerySet']


class SprintQuerySet(models.QuerySet):
    def committed(self) -> 'SprintQuerySet':
        """Every sprint but a draft: a draft belongs to the studio until it
        is committed, and shows nowhere else."""
        from apps.sprints.models.sprint import SprintStatus

        return self.exclude(status=SprintStatus.DRAFT)

    def with_task_stats(self) -> 'SprintQuerySet':
        """Each sprint's tasks counted by status in the same query, so `Sprint.task_stats` reads them rather than
        asking again, sprint by sprint."""
        from apps.sprints.services.tasks.task_status_counts import TaskStatusCounts

        return self.annotate(**{f'_count_{key}': count for key, count in TaskStatusCounts.counts('tasks').items()})
