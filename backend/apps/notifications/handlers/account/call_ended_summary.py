"""`CallEndedSummaryNotification` — in-app only. Fires when a 1:1
voice call ends with a transcript. Distinct from
MEETING_COMPLETED_SUMMARY which covers group ceremonies — this
event is the lightweight inbox entry for ad-hoc 1:1s.

Context shape (from `MeetingEndService.end_meeting`):

    {
        'call_id':    '<uuid>',
        'project_id': '<uuid>' or '',
    }
"""

from __future__ import annotations

from typing import Any

from apps.notifications.enums import NotificationCategory
from apps.notifications.enums import NotificationEvent
from apps.notifications.utils.links import app_base
from apps.notifications.utils.project_urls import ProjectUrls
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler


@register_handler
class CallEndedSummaryNotification(BaseNotification):
    event = NotificationEvent.CALL_ENDED_SUMMARY
    # Closest category fit; calls are tied to the meetings rail.
    category = NotificationCategory.MEETINGS
    email_eligible = False

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        call_id = str(context.get('call_id') or '')
        project_id = str(context.get('project_id') or '')
        if project_id:
            url = ProjectUrls.for_id(project_id).call(call_id)
        else:
            url = f'{app_base()}/calls/{call_id}'
        return {
            'title': 'Call summary is ready',
            'body': (
                'Your transcript is in. Open the call to revisit '
                'what was said.'
            ),
            'action_url': url,
        }

    def render(self) -> NotificationPayload:
        return NotificationPayload(
            email_subject=self.receipt.title,
            email_html='',
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=self.receipt.action_url,
        )
