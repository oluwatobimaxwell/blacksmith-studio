"""`TaskMessageAttachment` — a file the developer sent to the teammate with a message."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.sprints.models.task_message import TaskMessage

__all__ = ['TaskMessageAttachment']


class TaskMessageAttachment(BaseModel):
    """The file is in the bucket at the upload's key; the session it reaches
    saves a copy where the agent can open it."""

    message = models.ForeignKey(TaskMessage, on_delete=models.CASCADE, related_name='attachments')
    file = models.FileField(max_length=512)
    original_name = models.CharField(max_length=255)
    content_type = models.CharField(max_length=128, blank=True, default='')
    size = models.PositiveBigIntegerField(default=0)

    class Meta:
        ordering = ['created_at']

    def __str__(self) -> str:
        return self.original_name
