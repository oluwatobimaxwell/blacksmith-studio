"""`StudioChatReplyDoneNotification` — a reply finished, with the start of what the agent said last."""

from __future__ import annotations

from typing import Any

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.registry import register_handler
from apps.notifications.handlers.studio.code.base import StudioChatNotification


@register_handler
class StudioChatReplyDoneNotification(StudioChatNotification):
    event = NotificationEvent.STUDIO_CHAT_REPLY_DONE
    headline = '{chat} is done'
    # Every reply ending would be a lot of mail: this one stays in the bell and the browser.
    email_eligible = False

    @classmethod
    def eyebrow_of(cls, context: dict[str, Any]) -> str:
        return 'Done'

    @classmethod
    def lede_of(cls, context: dict[str, Any]) -> str:
        return f'the agent finished its reply in the {cls.chat_of(context)} chat.'
