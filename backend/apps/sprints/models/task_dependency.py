"""`TaskDependency` — one task that has to wait for another."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.sprints.models.task import Task
from apps.sprints.models.task_dependency_queryset import TaskDependencyQuerySet

__all__ = ['TaskDependency']


class TaskDependency(BaseModel):
    """`task` needs `depends_on` done first. Both are on the same sprint,
    never the same task, and never in a loop: the studio refuses those
    before a row is written."""

    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='dependencies')
    depends_on = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='dependents')
    created_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='+',
    )

    objects = TaskDependencyQuerySet.as_manager()

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['task', 'depends_on'], name='unique_task_dependency'),
            models.CheckConstraint(condition=~models.Q(task=models.F('depends_on')), name='task_dependency_not_self'),
        ]

    def __str__(self) -> str:
        return f'{self.task_id} needs {self.depends_on_id}'
