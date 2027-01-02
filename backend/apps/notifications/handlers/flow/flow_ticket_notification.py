"""`FlowTicketNotification` — what every Flow ticket notice shares: a headline and a line naming the ticket, a link to
it, and one email. A notice is a subclass that says its event and its words.

Context shape (from the stage action that sends it):

    {
        'task_id':    '<uuid>',
        'project_id': '<uuid>',
        'sprint_id':  '<uuid>',
    }
"""

from __future__ import annotations

from typing import Any, ClassVar

from django.template.loader import render_to_string

from apps.notifications.enums import NotificationCategory
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.tasks.helpers import fetch_task
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.utils.project_urls import ProjectUrls


class FlowTicketNotification(BaseNotification):
    category = NotificationCategory.SPRINTS
    #: Each takes `{ticket}`, the ticket's code and title, and `{project}`.
    headline: ClassVar[str]
    body: ClassVar[str]
    cta_label: ClassVar[str] = 'Open the ticket'
    #: The email's small line above the headline.
    eyebrow: ClassVar[str] = 'Flow'

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        task = fetch_task(context.get('task_id'))
        words = cls._words(task, context)
        return {
            'title': cls.headline.format(**words),
            'body': cls.body.format(**words),
            'action_url': cls._url(context, task),
        }

    def render(self) -> NotificationPayload:
        receipt = self.receipt
        html = render_to_string(
            'notifications/email/flow_ticket.html',
            {
                'user': self.user,
                'eyebrow': self.eyebrow,
                'headline': receipt.title,
                'body': receipt.body,
                'cta_url': receipt.action_url,
                'cta_label': self.cta_label,
            },
        )
        return NotificationPayload(
            email_subject=receipt.title,
            email_html=html,
            in_app_title=receipt.title,
            in_app_body=receipt.body,
            action_url=receipt.action_url,
        )

    @staticmethod
    def _words(task, context: dict[str, Any]) -> dict[str, str]:
        if task is None:
            return {'ticket': 'A ticket', 'project': 'your project'}
        return {'ticket': f'{task.code} {task.title}'.strip(), 'project': task.sprint.project.name}

    @staticmethod
    def _url(context: dict[str, Any], task) -> str:
        project = task.sprint.project if task else None
        sprint_id = context.get('sprint_id') or (task.sprint_id if task else '')
        return ProjectUrls.for_context(context, project).task(sprint_id, context.get('task_id'))
