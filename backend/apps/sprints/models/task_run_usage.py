"""`TaskRunUsage` — a usage row, attributed to the ticket's run it was made for."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.sprints.models.task_run import TaskRun

__all__ = ['TaskRunUsage']


class TaskRunUsage(BaseModel):
    """What a run cost is the sum of the usage rows linked to it here.

    A link rather than a column on the usage row, so the usage the whole
    product bills from knows nothing about tickets. Written as each row is
    recorded, so a run cut short is counted as much as one that finished.
    """

    run = models.ForeignKey(TaskRun, on_delete=models.CASCADE, related_name='usages')
    usage = models.OneToOneField('ai.LLMUsage', on_delete=models.CASCADE, related_name='task_run_usage')

    def __str__(self) -> str:
        return f'{self.usage_id} on {self.run_id}'
