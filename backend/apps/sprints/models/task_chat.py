"""`TaskChat` — one person's chat with a ticket's teammate."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.sprints.models.task import Task

__all__ = ['TaskChat']


class TaskChat(BaseModel):
    """A ticket's chat, its owner's alone from the first message on: whoever started it, whatever happens to the
    ticket after. A ticket reassigned keeps its old chats, private to whoever started them, and its new assignee
    starts a chat of their own; the newest is the one the ticket's work goes through. Its messages and its turns
    belong to it, and so does the teammate's transcript, kept under `session_key`."""

    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='chats')
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='+')
    #: Where the teammate's transcript of this chat is kept. The ticket's own id for a chat that was the ticket's
    #: only one before chats were kept apart, whose transcript is filed under it; `chat:<id>` for every other.
    session_key = models.CharField(max_length=80)

    class Meta:
        ordering = ['created_at']
        indexes = [models.Index(fields=['task', 'created_at'])]
