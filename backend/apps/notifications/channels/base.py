"""`NotificationChannel` — Strategy interface for delivery transports.

The dispatcher fans out to every enabled channel for a given user +
notification category. Adding a new transport (push, Slack, SMS) is a
new subclass — the dispatcher loop doesn't change.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.notifications.models import NotificationReceipt
    from apps.notifications.utils.payloads import NotificationPayload


class NotificationChannel(ABC):
    @abstractmethod
    def deliver(
        self,
        *,
        receipt: 'NotificationReceipt',
        payload: 'NotificationPayload',
    ) -> None:
        """Deliver the payload. Channels stamp their own state on
        the receipt (e.g. `email_dispatched_at`) so a re-delivery
        attempt can tell what's already done."""
