"""`ChatHistoryWindow` — a chat's history a page at a time: its newest turns up to a moment, and what was said among
them."""

from __future__ import annotations

from datetime import datetime

from django.db.models import QuerySet

from apps.sprints.models import TaskMessage, TaskRun
from apps.sprints.services.chats.chat_history_page import ChatHistoryPage

__all__ = ['ChatHistoryWindow']


class ChatHistoryWindow:
    """A page is the newest `turns` turns made at or before `upto` (or ever, without it) and every message since the
    turn just before them, so the first turn of a page keeps the message it answers. Runs and messages are cut at the
    same moment, the one turn's, so a page of each never disagrees with the other; rows made at that very moment go
    to the older page, which takes everything at or before it."""

    def __init__(self, turns: int, upto: datetime | None = None) -> None:
        self.turns = turns
        self.upto = upto

    def page(self, runs: QuerySet[TaskRun], messages: QuerySet[TaskMessage]) -> ChatHistoryPage:
        if self.upto is not None:
            runs = runs.filter(created_at__lte=self.upto)
            messages = messages.filter(created_at__lte=self.upto)
        start = self._start(runs)
        if start is not None:
            runs = runs.filter(created_at__gt=start)
            messages = messages.filter(created_at__gt=start)
        return ChatHistoryPage(runs=runs.order_by('created_at'), messages=messages.order_by('created_at'), start=start)

    def _start(self, runs: QuerySet[TaskRun]) -> datetime | None:
        """When the newest turn before the page was made; None when the page holds every turn left."""
        before = runs.order_by('-created_at').values_list('created_at', flat=True)[self.turns:self.turns + 1]
        return next(iter(before), None)
