"""`NotificationReceipts`: marking a person's notifications read or unread, and telling their open tabs."""

from __future__ import annotations

from django.utils import timezone

from apps.notifications.models import NotificationReceipt
from apps.notifications.services.notice_events import NoticeEvents

__all__ = ['NotificationReceipts']


class NotificationReceipts:
    def __init__(self, user) -> None:
        self.user = user
        self.mine = NotificationReceipt.objects.filter(user=user)

    def mark_read(self, pk: str) -> bool:
        """Whether the receipt is theirs."""
        return bool(self.mark_read_where(pk=pk)) or self.mine.filter(pk=pk).exists()

    def mark_unread(self, pk: str) -> bool:
        """Whether the receipt is theirs."""
        marked = self.mine.filter(pk=pk, read_at__isnull=False).update(read_at=None)
        self._told(marked)
        return bool(marked) or self.mine.filter(pk=pk).exists()

    def mark_all_read(self, project_id: str | None = None) -> int:
        return self.mark_read_where(**({'context__project_id': project_id} if project_id else {}))

    def mark_read_where(self, **filters) -> int:
        marked = self.mine.filter(read_at__isnull=True, **filters).update(read_at=timezone.now())
        self._told(marked)
        return marked

    def _told(self, marked: int) -> None:
        if marked:
            NoticeEvents.read(self.user.id)
