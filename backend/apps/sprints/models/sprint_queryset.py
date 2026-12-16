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
        from django.db.models import Count, Q

        return self.annotate(
            _count_total=Count('tasks'),
            _count_draft=Count('tasks', filter=Q(tasks__status='draft')),
            _count_todo=Count('tasks', filter=Q(tasks__status='todo')),
            _count_in_progress=Count('tasks', filter=Q(tasks__status='in_progress')),
            _count_in_review=Count('tasks', filter=Q(tasks__status='in_review')),
            _count_walkthrough=Count('tasks', filter=Q(tasks__status='walkthrough')),
            _count_qa=Count('tasks', filter=Q(tasks__status='qa')),
            _count_design_review=Count('tasks', filter=Q(tasks__status='design_review')),
            _count_blocked=Count('tasks', filter=Q(tasks__status='blocked')),
            _count_completed=Count('tasks', filter=Q(tasks__status='done')),
            _count_cancelled=Count('tasks', filter=Q(tasks__status='cancelled')),
        )
