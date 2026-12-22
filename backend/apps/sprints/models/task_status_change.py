"""`TaskStatusChange`: one move of a ticket into a status, kept for as long as the ticket.

The ticket's own history, apart from `SprintEvent`: events go with their sprint and some
moves (drafts promoted on commit) are told once for a whole batch, so they cannot say how
long a ticket sat anywhere. A row with no `from_status` is the ticket's creation.
"""

from django.db import models
from django.utils import timezone

from apps.sprints.models.task import Task, TaskStatus
from utils.models import BaseModel


class TaskStatusChange(BaseModel):
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='status_changes')
    from_status = models.CharField(max_length=16, choices=TaskStatus.choices, blank=True, default='')
    to_status = models.CharField(max_length=16, choices=TaskStatus.choices)
    changed_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['changed_at']
        indexes = [models.Index(fields=['task', 'changed_at'])]

    def __str__(self) -> str:
        return f'{self.from_status or "created"} → {self.to_status}'
