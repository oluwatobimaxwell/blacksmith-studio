"""`StudioChatReviewedNotification` — the reviewer approved the chat's pull request, or asked for changes on it."""

from __future__ import annotations

from typing import Any

from apps.notifications.enums import NotificationEvent
from apps.notifications.utils.studio_speaker import STUDIO_REVIEWER
from apps.notifications.handlers.registry import register_handler
from apps.notifications.handlers.studio.code.base import StudioChatNotification


@register_handler
class StudioChatReviewedNotification(StudioChatNotification):
    event = NotificationEvent.STUDIO_CHAT_REVIEWED
    speaker = STUDIO_REVIEWER
    cta_label = 'Read the review'

    @classmethod
    def title_of(cls, context: dict[str, Any]) -> str:
        verdict = 'approved' if context.get('approved') else 'asked for changes on'
        return f"The reviewer {verdict} #{context.get('pr_number')}"

    @classmethod
    def eyebrow_of(cls, context: dict[str, Any]) -> str:
        return 'Approved' if context.get('approved') else 'Changes requested'

    @classmethod
    def lede_of(cls, context: dict[str, Any]) -> str:
        number, chat = context.get('pr_number'), cls.chat_of(context)
        if context.get('approved'):
            return f'the reviewer approved pull request #{number} from the {chat} chat.'
        return f'the reviewer asked for changes on pull request #{number} from the {chat} chat.'

    @classmethod
    def quote_of(cls, context: dict[str, Any], body: str) -> str:
        return str(context.get('summary') or '')
