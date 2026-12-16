"""`ProjectSetupIncompleteNudgeNotification` — fires when a project
sits in `setup_status=INCOMPLETE` 24h after creation.

Context shape (from `project_setup_incomplete_sweep`):

    {
        'date':       'YYYY-MM-DD',
        'project_id': '<uuid>',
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
from apps.notifications.handlers.setup.helpers import fetch_project


@register_handler
class ProjectSetupIncompleteNudgeNotification(BaseNotification):
    event = NotificationEvent.PROJECT_SETUP_INCOMPLETE_NUDGE
    category = NotificationCategory.SPRINTS

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        project = fetch_project(context.get('project_id'))
        name = project.name if project else 'your project'
        return {
            'title': f'Finish setting up {name}',
            'body': (
                'Tell us a bit more so the team can start drafting your '
                'plan — it only takes a couple of minutes.'
            ),
            'action_url': ProjectUrls.for_context(context, project).home(),
        }

    def render(self) -> NotificationPayload:
        first = (self.user.first_name or '').strip() or 'there'
        project = fetch_project(self.context.get('project_id'))
        name = project.name if project else 'your project'
        url = ProjectUrls.for_context(self.context, project).home()
        headline = f'Finish setting up {name}'

        ctx = {
            'user': self.user,
            'first_name': first,
            'project': project,
            'headline': headline,
            'cta_url': url,
            'cta_label': 'Finish setup',
            'summary_rows': (
                [{'label': 'Project', 'value': name, 'mono': False}]
                if project else []
            ),
        }
        html = render_to_string(
            'notifications/email/project_setup_incomplete_nudge.html', ctx,
        )
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=url,
        )
