"""`SprintStartedNotification` — fires when the sprint kickoff job
flips a sprint to `active` and promotes its tasks.

Context shape (from `apps.teammates.services.ceremonies.sprint_kickoff.job`):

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
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.utils.project_urls import ProjectUrls
from apps.notifications.handlers.sprints.helpers import fetch_sprint, project_repo, sprint_summary_rows
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler


@register_handler
class SprintStartedNotification(BaseNotification):
    event = NotificationEvent.SPRINT_STARTED
    category = NotificationCategory.SPRINTS

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        sprint = fetch_sprint(context.get('sprint_id'))
        first = (user.first_name or '').strip() or 'there'
        return {
            'title': _headline(sprint),
            'body': (
                f'Your AI engineering team just kicked off the sprint, '
                f'{first}. Tasks are on the board and ready to pull.'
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
            'cta_label': 'Open the sprint board',
            'summary_rows': sprint_summary_rows(
                sprint=sprint, project_name=project_name, repo=repo,
            ),
        }
        html = render_to_string(
            'notifications/email/sprint_started.html', ctx,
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
        return 'Your sprint is live'
    return f'Sprint {sprint.number} — {sprint.name} is live'
