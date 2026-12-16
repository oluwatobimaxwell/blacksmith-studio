"""`SprintMissedRetroNotification` — fires when a scheduled retro
call goes MISSED via the periodic sweep. Distinct from the generic
`MEETING_MISSED` so the user can opt into sprint-cadence nags
without subscribing to every missed meeting.

Context shape:

    {
        'project_id': '<uuid>',
        'sprint_id':  '<uuid>',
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
from apps.notifications.handlers.sprints.helpers import fetch_sprint, project_repo, sprint_summary_rows


@register_handler
class SprintMissedRetroNotification(BaseNotification):
    event = NotificationEvent.SPRINT_MISSED_RETRO
    category = NotificationCategory.SPRINTS

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        sprint = fetch_sprint(context.get('sprint_id'))
        return {
            'title': _headline(sprint),
            'body': (
                'Reschedule the retro to unblock the next sprint — the '
                'team needs the recap to plan ahead.'
            ),
            'action_url': ProjectUrls.for_context(
                context, getattr(sprint, 'project', None),
            ).sprint(context.get('sprint_id')),
        }

    def render(self) -> NotificationPayload:
        first = (self.user.first_name or '').strip() or 'there'
        sprint = fetch_sprint(self.context.get('sprint_id'))
        project = sprint.project if sprint else None
        project_name = project.name if project else ''
        repo = project_repo(project)
        url = ProjectUrls.for_context(self.context, project).sprint(
            self.context.get('sprint_id'),
        )
        headline = _headline(sprint)

        ctx = {
            'user': self.user,
            'first_name': first,
            'sprint': sprint,
            'project': project,
            'headline': headline,
            'cta_url': url,
            'cta_label': 'Reschedule the retro',
            'summary_rows': sprint_summary_rows(
                sprint=sprint, project_name=project_name, repo=repo,
            ),
        }
        html = render_to_string(
            'notifications/email/sprint_missed_retro.html', ctx,
        )
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=url,
        )


def _headline(sprint) -> str:
    if sprint is None:
        return 'You missed the sprint retro'
    return f'Sprint {sprint.number} — retro was missed'
