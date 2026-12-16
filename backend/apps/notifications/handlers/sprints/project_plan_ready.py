"""`ProjectPlanReadyNotification` — fires when the project-planning
agent finishes drafting the development plan (and its first sprint).

Context shape (from `apps.teammates.services.project_planning.service`):

    {
        'project_id': '<uuid>',
        'sprint_id':  '<uuid>',
        'sprint_number': int,
    }
"""

from __future__ import annotations

from typing import Any

from django.template.loader import render_to_string

from apps.ai.team_duties import TeamDuty
from apps.ai.utils.agent_identity import duty_holder_name
from apps.notifications.enums import NotificationCategory
from apps.notifications.enums import NotificationEvent
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.utils.project_urls import ProjectUrls
from apps.notifications.handlers.sprints.helpers import fetch_sprint, project_repo, sprint_summary_rows
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler


@register_handler
class ProjectPlanReadyNotification(BaseNotification):
    event = NotificationEvent.PROJECT_PLAN_READY
    category = NotificationCategory.SPRINTS

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        return {
            'title': 'Your development plan is ready',
            'body': (
                f"{duty_holder_name(TeamDuty.PLAN_SPRINTS)} mapped out the project and proposed the first "
                "sprint. Read it and accept it, and its tickets get "
                "written from the code."
            ),
            'action_url': ProjectUrls.for_context(context).sprint(
                context.get('sprint_id'),
            ),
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
        headline = 'Your development plan is ready'

        ctx = {
            'user': self.user,
            'first_name': first,
            'sprint': sprint,
            'project': project,
            'headline': headline,
            'cta_url': url,
            'cta_label': 'Review the sprint',
            'summary_rows': sprint_summary_rows(
                sprint=sprint, project_name=project_name, repo=repo,
            ),
        }
        html = render_to_string(
            'notifications/email/project_plan_ready.html', ctx,
        )
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=url,
        )
