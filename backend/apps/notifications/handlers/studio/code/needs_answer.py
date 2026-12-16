"""`StudioChatNeedsAnswerNotification` — the agent asked a question, or has a plan to approve, and the reply waits on it."""

from __future__ import annotations

from typing import Any

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.registry import register_handler
from apps.notifications.handlers.studio.code.base import StudioChatNotification


@register_handler
class StudioChatNeedsAnswerNotification(StudioChatNotification):
    event = NotificationEvent.STUDIO_CHAT_NEEDS_ANSWER
    cta_label = 'Answer in the chat'

    @classmethod
    def title_of(cls, context: dict[str, Any]) -> str:
        chat = cls.chat_of(context)
        return f'{chat} has a plan for you' if context.get('is_plan') else f'{chat} needs your answer'

    @classmethod
    def eyebrow_of(cls, context: dict[str, Any]) -> str:
        return 'Plan to approve' if context.get('is_plan') else 'Waiting on you'

    @classmethod
    def lede_of(cls, context: dict[str, Any]) -> str:
        chat = cls.chat_of(context)
        if context.get('is_plan'):
            return f'the agent has a plan in the {chat} chat. It starts work once you approve it, or changes it if you send it back.'
        return f'the agent stopped to ask you something in the {chat} chat. It carries on once you answer.'

    @classmethod
    def quote_of(cls, context: dict[str, Any], body: str) -> str:
        return '' if context.get('is_plan') else body
