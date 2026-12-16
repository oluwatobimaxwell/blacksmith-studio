"""`MeetingScheduledNotification` — fires when a scheduled meeting
row lands (ceremony auto-scheduling or manual scheduling from the
calendar surface).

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
class MeetingScheduledNotification(BaseNotification):
    event = NotificationEvent.MEETING_SCHEDULED
    category = NotificationCategory.MEETINGS

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        call = fetch_call(context.get('call_id'))
        when = format_scheduled_at(call)
        title = call_title(call)
        body = (
            f'{title} is on the calendar'
            f'{f" for {when}" if when else ""}.'
        )
        return {
            'title': f'{title} scheduled',
            'body': body,
            'action_url': ProjectUrls.for_context(
                context, getattr(call, 'project', None),
            ).meeting(context.get('call_id')),
        }

    def render(self) -> NotificationPayload:
        first = (self.user.first_name or '').strip() or 'there'
        call = fetch_call(self.context.get('call_id'))
        project = call.project if call else None
        project_name = project.name if project else ''
        repo = project_repo(project)
        title = call_title(call)
        url = ProjectUrls.for_context(self.context, project).meeting(
            self.context.get('call_id'),
        )
        headline = f'{title} is on your calendar'

        ctx = {
            'user': self.user,
            'first_name': first,
            'call': call,
            'project': project,
            'meeting_title': title,
            'headline': headline,
            'cta_url': url,
            'cta_label': 'View the meeting',
            'summary_rows': meeting_summary_rows(
                call=call, project_name=project_name, repo=repo,
            ),
            'attendees': agent_attendees(call),
        }
        html = render_to_string(
            'notifications/email/meeting_scheduled.html', ctx,
        )
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=url,
        )
