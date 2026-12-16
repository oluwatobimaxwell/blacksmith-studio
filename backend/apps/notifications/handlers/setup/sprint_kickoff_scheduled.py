"""`SprintKickoffScheduledNotification` — fires when a sprint
kickoff `Call(type=scheduled, ceremony_kind='sprint_kickoff')` row
lands. Distinct from the generic `MEETING_SCHEDULED` so the user
sees the sprint context up front.

Context shape (from `BaseCeremonyScheduler.schedule`):

    {
        'project_id': '<uuid>',
        'call_id':    '<uuid>',
        'sprint_id':  '<uuid>',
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
from apps.notifications.handlers.setup.helpers import fetch_call


@register_handler
class SprintKickoffScheduledNotification(BaseNotification):
    event = NotificationEvent.SPRINT_KICKOFF_SCHEDULED
    category = NotificationCategory.SPRINTS

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        call = fetch_call(context.get('call_id'))
        when = (
            call.scheduled_at.strftime('%a %b %d, %H:%M UTC')
            if call and call.scheduled_at else ''
        )
        return {
            'title': 'Sprint kickoff is on the calendar',
            'body': (
                f'Your team booked a kickoff'
                f'{f" for {when}" if when else ""} — drop in when '
                f'it starts to take it from agenda.'
            ),
            'action_url': ProjectUrls.for_context(
                context, getattr(call, 'project', None),
            ).meeting(context.get('call_id')),
        }

    def render(self) -> NotificationPayload:
        first = (self.user.first_name or '').strip() or 'there'
        call = fetch_call(self.context.get('call_id'))
        url = ProjectUrls.for_context(
            self.context, getattr(call, 'project', None),
        ).meeting(self.context.get('call_id'))
        headline = 'Sprint kickoff is on your calendar'
        when = (
            call.scheduled_at.strftime('%a %b %d, %H:%M UTC')
            if call and call.scheduled_at else ''
        )

        ctx = {
            'user': self.user,
            'first_name': first,
            'call': call,
            'when': when,
            'headline': headline,
            'cta_url': url,
            'cta_label': 'See the kickoff',
            'summary_rows': _summary_rows(call, when),
            'attendees': _attendees(call),
        }
        html = render_to_string(
            'notifications/email/sprint_kickoff_scheduled.html', ctx,
        )
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=url,
        )


def _summary_rows(call, when: str) -> list[dict]:
    rows: list[dict] = []
    if call is not None:
        title = call.title or 'Sprint kickoff'
        rows.append({'label': 'Meeting', 'value': title, 'mono': False})
        if call.project_id:
            try:
                rows.append({
                    'label': 'Project',
                    'value': call.project.name,
                    'mono': False,
                })
            except Exception:
                pass
    if when:
        rows.append({'label': 'When', 'value': when, 'mono': False})
    return rows


def _attendees(call) -> list[dict]:
    """Same `{agent_slug, agent_label}` shape the meetings batch uses
    so the `_attendee_strip.html` partial renders the same way."""
    from apps.notifications.handlers.meetings.helpers import agent_attendees
    return agent_attendees(call)
