"""`ChatHistoryPage` — one page of a chat's history, as `ChatHistoryWindow` reads it."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime

from django.db.models import QuerySet

from apps.sprints.models import TaskMessage, TaskRun

__all__ = ['ChatHistoryPage']


@dataclass(frozen=True)
class ChatHistoryPage:
    """One page of a chat's history, oldest first."""

    runs: QuerySet[TaskRun]
    messages: QuerySet[TaskMessage]
    #: Where the page starts: the next older page is everything at or before it. None when it reaches the chat's start.
    start: datetime | None
