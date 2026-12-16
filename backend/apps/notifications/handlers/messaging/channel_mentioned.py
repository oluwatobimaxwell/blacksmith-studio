"""`ChannelMentionedNotification` — fires when an agent's reply in a
channel addresses the apprentice (via `@apprentice` / `@you` / a
first-name mention) and the apprentice's `last_read_at` is older
than the message.

Debounced 5 minutes per channel per user via the subject_id bucket
the dispatcher builds at trigger time.

Context shape (from `MessagePersister`):

    {
        'conversation_id': '<uuid>',
        'project_id':      '<uuid>' or '',
        'message_id':      '<uuid>',
        'sender_label':    'the EM',
        'snippet':         'short preview text',
    }
"""

from __future__ import annotations

from typing import Any

from django.template.loader import render_to_string

from apps.notifications.enums import NotificationCategory
from apps.notifications.enums import NotificationEvent
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler
from apps.notifications.handlers.messaging.helpers import (
    channel_mention_summary_rows,
    conversation_label,
    conversation_url,
    fetch_conversation,
)


@register_handler
class ChannelMentionedNotification(BaseNotification):
    event = NotificationEvent.CHANNEL_MENTIONED
    category = NotificationCategory.CHANNELS_DMS

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        convo = fetch_conversation(context.get('conversation_id'))
        sender = context.get('sender_label') or 'A teammate'
        where = conversation_label(convo)
        return {
            'title': f'{sender} mentioned you in {where}',
            'body': (context.get('snippet') or '')[:240]
            or 'Drop in to reply when you get a moment.',
            'action_url': conversation_url(
                str(context.get('conversation_id') or ''),
                str(context.get('project_id') or ''),
            ),
        }

    def render(self) -> NotificationPayload:
        first = (self.user.first_name or '').strip() or 'there'
        convo = fetch_conversation(self.context.get('conversation_id'))
        sender = self.context.get('sender_label') or 'A teammate'
        where = conversation_label(convo)
        url = conversation_url(
            str(self.context.get('conversation_id') or ''),
            str(self.context.get('project_id') or ''),
        )
        headline = f'{sender} mentioned you in {where}'

        ctx = {
            'user': self.user,
            'first_name': first,
            'conversation': convo,
            'sender': sender,
            'sender_agent_slug': self.context.get('sender_agent_slug') or '',
            'snippet': (self.context.get('snippet') or '').strip(),
            'headline': headline,
            'cta_url': url,
            'cta_label': 'Open the channel',
            'summary_rows': channel_mention_summary_rows(
                conversation=convo, sender_label=sender,
            ),
        }
        html = render_to_string(
            'notifications/email/channel_mentioned.html', ctx,
        )
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=url,
        )
