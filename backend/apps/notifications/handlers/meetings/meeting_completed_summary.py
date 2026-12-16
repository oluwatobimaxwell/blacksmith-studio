"""`MeetingCompletedSummaryNotification` — fires after a meeting
ends and the post-meeting artifact-drafting job finishes. Wraps the
short recap + any artifacts the ceremony produced (sprint plan,
retro doc, etc.).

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
    meeting_summary_rows,
    project_repo,
)


@register_handler
class MeetingCompletedSummaryNotification(BaseNotification):
    event = NotificationEvent.MEETING_COMPLETED_SUMMARY
    category = NotificationCategory.MEETINGS

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        call = fetch_call(context.get('call_id'))
        title = call_title(call)
        return {
            'title': f'{title} — summary is ready',
            'body': (
                'The recap, outcomes, and any drafted artifacts are '
                'waiting on the meeting page.'
            ),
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
        headline = f'{title} summary is ready'

        ctx = {
            'user': self.user,
            'first_name': first,
            'call': call,
            'project': project,
            'meeting_title': title,
            'headline': headline,
            'cta_url': url,
            'cta_label': 'Open the summary',
            'summary_rows': meeting_summary_rows(
                call=call,
                project_name=project_name,
                repo=repo,
                include_when=False,
            ),
            'attendees': agent_attendees(call),
        }
        html = render_to_string(
            'notifications/email/meeting_completed_summary.html', ctx,
        )
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=url,
        )
