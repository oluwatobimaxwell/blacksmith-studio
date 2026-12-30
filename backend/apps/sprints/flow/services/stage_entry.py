"""`StageEntry` — when a ticket entered the stage it is in now: its last move into it, or when it last changed for a
ticket with no recorded move."""

from __future__ import annotations

from datetime import datetime

from django.db.models import OuterRef, QuerySet, Subquery
from django.db.models.functions import Coalesce

from apps.sprints.models import Task, TaskStatusChange


class StageEntry:
    @staticmethod
    def annotated(tasks: QuerySet[Task]) -> QuerySet[Task]:
        """`tasks`, each with `entered_at`."""
        entered = (
            TaskStatusChange.objects.filter(task=OuterRef('pk'), to_status=OuterRef('status'))
            .order_by('-changed_at')
            .values('changed_at')[:1]
        )
        return tasks.annotate(entered_at=Coalesce(Subquery(entered), 'updated_at'))

    @classmethod
    def of(cls, task: Task) -> datetime:
        """When `task`, as it is saved now, entered its stage."""
        return cls.annotated(Task.objects.filter(pk=task.pk)).values_list('entered_at', flat=True).get()
