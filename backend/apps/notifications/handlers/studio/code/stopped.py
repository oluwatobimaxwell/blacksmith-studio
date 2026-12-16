"""`StudioChatStoppedNotification` — a reply failed, with the reason it gave."""

from __future__ import annotations

from typing import Any

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.registry import register_handler
from apps.notifications.handlers.studio.code.base import StudioChatNotification


@register_handler
class StudioChatStoppedNotification(StudioChatNotification):
    event = NotificationEvent.STUDIO_CHAT_STOPPED
    headline = '{chat} stopped'

    @classmethod
    def eyebrow_of(cls, context: dict[str, Any]) -> str:
        return 'Stopped'

    @classmethod
    def lede_of(cls, context: dict[str, Any]) -> str:
        return f"the agent's reply in the {cls.chat_of(context)} chat stopped before it finished. Open the chat to try again."
