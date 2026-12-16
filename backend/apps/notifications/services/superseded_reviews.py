"""`SupersededReviews` — a newer review of a task retires the older ones.

Each review round is its own receipt, so a re-review still mails. But
only the latest verdict is worth acting on, and 80 rounds of one task
used to sit unread on the bell.
"""

from __future__ import annotations

from django.utils import timezone

from apps.notifications.enums import NotificationEvent
from apps.notifications.models import NotificationReceipt

__all__ = ['SupersededReviews']


class SupersededReviews:
    event = NotificationEvent.PR_REVIEW_COMPLETED

    @staticmethod
    def task_key(subject_id: str) -> str:
        """Review subjects are `<task_id>:<commit_sha>`."""
        return subject_id.split(':', 1)[0]

    def retire_older_than(self, receipt: NotificationReceipt) -> int:
        task_key = self.task_key(receipt.subject_id)
        if not task_key:
            return 0
        return (
            NotificationReceipt.objects
            .filter(
                user_id=receipt.user_id,
                event_kind=self.event.value,
                subject_id__startswith=f'{task_key}:',
                read_at__isnull=True,
            )
            .exclude(pk=receipt.pk)
            .update(read_at=timezone.now())
        )
