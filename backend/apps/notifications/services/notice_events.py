"""`NoticeEvents`: tells a person's open tabs that their notifications changed, so the bell, the feed and the
applications badge read again. One arriving carries its text, which a hidden tab shows as a browser notification."""

from __future__ import annotations

from apps.realtime_v2.bus import RealtimeBus

from apps.notifications.models import NotificationReceipt

__all__ = ['NoticeEvents']


class NoticeEvents:
    @staticmethod
    def arrived(receipt: NotificationReceipt) -> None:
        RealtimeBus.notice.publish(
            receipt.user_id, 'arrived',
            project_id=receipt.context.get('project_id'),
            id=str(receipt.id),
            kind=receipt.event_kind,
            title=receipt.title,
            body=receipt.body,
            action_url=receipt.action_url,
        )

    @staticmethod
    def read(user_id: int) -> None:
        RealtimeBus.notice.publish(user_id, 'read')
