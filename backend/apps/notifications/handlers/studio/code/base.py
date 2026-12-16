"""`StudioChatNotification` — a studio code session that needs its developer. The bell and the browser tell them at
once; an email follows only when it is still unread a while later.

Context shape (from `StudioNotices`): `project_id`, `session_id`, `chat` (its title), and each kind's own `text`.

Each kind says, for its email, who it is from, the label over the headline, the sentence after the greeting, the
words quoted under it, and the button."""

from __future__ import annotations

from datetime import timedelta
from typing import Any, ClassVar

from django.template.loader import render_to_string

from apps.notifications.enums import NotificationCategory
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.utils.project_urls import ProjectUrls
from apps.notifications.utils.snippet import snippet
from apps.notifications.utils.studio_speaker import STUDIO_AGENT, StudioSpeaker
from apps.notifications.handlers.base import BaseNotification


class StudioChatNotification(BaseNotification):
    category = NotificationCategory.STUDIO
    email_when_unread_after = timedelta(minutes=10)
    #: The title, given the chat's name.
    headline: ClassVar[str] = ''
    speaker: ClassVar[StudioSpeaker] = STUDIO_AGENT
    cta_label: ClassVar[str] = 'Open the chat'

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        return {
            'title': cls.title_of(context),
            'body': snippet(str(context.get('text') or '')),
            'action_url': ProjectUrls.for_context(context).studio_chat(context.get('session_id')),
        }

    @classmethod
    def title_of(cls, context: dict[str, Any]) -> str:
        return cls.headline.format(chat=cls.chat_of(context))

    @staticmethod
    def chat_of(context: dict[str, Any]) -> str:
        return context.get('chat') or 'Your chat'

    @classmethod
    def eyebrow_of(cls, context: dict[str, Any]) -> str:
        return 'Studio'

    @classmethod
    def lede_of(cls, context: dict[str, Any]) -> str:
        """The sentence after "Hi {name},"."""
        return f'the {cls.chat_of(context)} chat has something for you.'

    @classmethod
    def quote_of(cls, context: dict[str, Any], body: str) -> str:
        """What the speaker said, quoted under their face; '' for none."""
        return body

    def render(self) -> NotificationPayload:
        first = (self.user.first_name or '').strip() or 'there'
        lede = self.lede_of(self.context)
        quote = self.quote_of(self.context, self.receipt.body)
        html = render_to_string('notifications/email/studio_chat.html', {
            'first_name': first,
            'eyebrow': self.eyebrow_of(self.context),
            'title': self.receipt.title,
            'lede': lede,
            'quote': quote,
            'speaker': self.speaker,
            'cta_url': self.receipt.action_url,
            'cta_label': self.cta_label,
        })
        text = '\n\n'.join(
            part for part in (f'Hi {first}, {lede}', quote, f'{self.cta_label}: {self.receipt.action_url}') if part
        )
        return NotificationPayload(
            email_subject=self.receipt.title,
            email_html=html,
            email_text=text,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=self.receipt.action_url,
        )
