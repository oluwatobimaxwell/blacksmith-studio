"""`MeetingStartingNowNotification` — in-app only (push to follow).

Fires when a scheduled call's `started_at` is stamped by the join
endpoint. Today we fire unconditionally on first join because we
don't track viewer presence — once Phase 10 lands push, the
condition tightens to "user isn't on the meeting page."

Context shape (from `CallService.join_scheduled_call`):

    {
        'project_id': '<uuid>',
        'call_id':    '<uuid>',
    }
"""

from __future__ import annotations

from typing import Any

from apps.notifications.enums import NotificationCategory
from apps.notifications.enums import NotificationEvent
from apps.notifications.utils.project_urls import ProjectUrls
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler
from apps.notifications.handlers.setup.helpers import fetch_call


@register_handler
class MeetingStartingNowNotification(BaseNotification):
    event = NotificationEvent.MEETING_STARTING_NOW
    category = NotificationCategory.MEETINGS
    # In-app only — push is the natural transport for "now"
    # notifications; Phase 10 wires it. Email would be too late.
    email_eligible = False

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        call = fetch_call(context.get('call_id'))
        title = (call.title if call and call.title else 'Your meeting')
        return {
            'title': f'{title} is starting now',
            'body': 'The room is live — drop in.',
            'action_url': ProjectUrls.for_context(
                context, getattr(call, 'project', None),
            ).meeting_live(context.get('call_id')),
        }

    def render(self) -> NotificationPayload:
        return NotificationPayload(
            email_subject=self.receipt.title,
            email_html='',
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=self.receipt.action_url,
        )
