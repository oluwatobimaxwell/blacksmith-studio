"""`SprintCompletedNotification` — fires when a sprint flips to
COMPLETED (either via the retro ceremony or the manual sprint-end
flow).

Context shape:

    {
        'project_id': '<uuid>',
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
from apps.notifications.handlers.sprints.helpers import fetch_sprint, project_repo, sprint_summary_rows


@register_handler
class SprintCompletedNotification(BaseNotification):
    event = NotificationEvent.SPRINT_COMPLETED
    category = NotificationCategory.SPRINTS

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        sprint = fetch_sprint(context.get('sprint_id'))
        return {
            'title': _headline(sprint),
            'body': (
                'Tasks closed, the board is clear. Run the retro to '
                'shape the next sprint or jump straight into planning.'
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
            'cta_label': 'Open the sprint',
            'summary_rows': sprint_summary_rows(
                sprint=sprint, project_name=project_name, repo=repo,
            ),
        }
        html = render_to_string(
            'notifications/email/sprint_completed.html', ctx,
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
        return 'Sprint wrapped'
    return f'Sprint {sprint.number} — {sprint.name} wrapped'
