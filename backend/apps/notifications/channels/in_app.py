"""`InAppChannel` — the receipt row IS the inbox.

Delivery is a no-op because writing the row at dispatch time already
makes it visible to the inbox endpoint. The class exists so the
dispatcher loop stays symmetric ("for channel in enabled_channels:
channel.deliver(...)") and so a future push-notification ping can
hook in here without changing the receipt model.
"""

from __future__ import annotations

from apps.notifications.models import NotificationReceipt
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.channels.base import NotificationChannel


class InAppChannel(NotificationChannel):
    def deliver(
        self,
        *,
        receipt: NotificationReceipt,
        payload: NotificationPayload,
    ) -> None:
        # Receipt row already exists — the inbox endpoint reads it.
        # Hook for future push pings goes here.
        return
