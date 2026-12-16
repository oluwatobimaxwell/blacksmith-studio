"""`MeetingReminder15mNotification` — fires 15 minutes before a
scheduled meeting kicks off. Scheduled by a Celery ETA queued at
meeting-creation time.

Context shape:

    {
        'project_id': '<uuid>',
        'call_id':    '<uuid>',
    }
"""

from __future__ import annotations

from typing import Any

from django.template.loader import render_to_string

from apps.notifications.enums import NotificationCategory
from apps.notifications.enums import NotificationEvent
from apps.notifications.utils.project_urls import ProjectUrls
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler
from apps.notifications.handlers.meetings.helpers import (
    agent_attendees,
    call_title,
    fetch_call,
    format_scheduled_at,
    meeting_summary_rows,
    project_repo,
)


@register_handler
class MeetingReminder15mNotification(BaseNotification):
    event = NotificationEvent.MEETING_REMINDER_15M
    category = NotificationCategory.MEETINGS

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        call = fetch_call(context.get('call_id'))
        title = call_title(call)
        return {
            'title': f'{title} starts in 15 minutes',
            'body': 'Time to grab a coffee and warm up — your team is queuing up.',
            'action_url': ProjectUrls.for_context(
                context, getattr(call, 'project', None),
            ).meeting_live(context.get('call_id')),
        }

    def render(self) -> NotificationPayload:
        first = (self.user.first_name or '').strip() or 'there'
        call = fetch_call(self.context.get('call_id'))
        project = call.project if call else None
        project_name = project.name if project else ''
        repo = project_repo(project)
        title = call_title(call)
        url = ProjectUrls.for_context(self.context, project).meeting_live(
            self.context.get('call_id'),
        )
        headline = f'{title} starts in 15 minutes'

        ctx = {
            'user': self.user,
            'first_name': first,
            'call': call,
            'project': project,
            'meeting_title': title,
            'when': format_scheduled_at(call),
            'headline': headline,
            'cta_url': url,
            'cta_label': 'Join the meeting',
            'summary_rows': meeting_summary_rows(
                call=call, project_name=project_name, repo=repo,
            ),
            'attendees': agent_attendees(call),
        }
        html = render_to_string(
            'notifications/email/meeting_reminder_15m.html', ctx,
        )
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=url,
        )
