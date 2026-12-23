"""`DeliverySwitchedNotification` — fires when a project moves between sprints and Flow, in place of the notices the
sprints it closes would send.

Context shape:

    {
        'project_id':    '<uuid>',
        'delivery_mode': 'flow' | 'sprint',
    }
"""

from __future__ import annotations

from typing import Any

from django.template.loader import render_to_string

from apps.notifications.enums import NotificationCategory
from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.utils.project_urls import ProjectUrls
from apps.projects.models.enums.delivery_mode import DeliveryMode

#: What each mode says, by the mode the project moved to.
WORDS: dict[str, dict[str, str]] = {
    DeliveryMode.FLOW: {
        'headline': '{project} now runs on Flow',
        'body': (
            'Its open tickets are on the board, each at the stage it had reached. '
            'Each sprint became a goal, and its booked calls were cancelled.'
        ),
        'cta_label': 'Open the board',
        'page': 'board',
    },
    DeliveryMode.SPRINT: {
        'headline': '{project} runs in sprints again',
        'body': 'Its open tickets went back to the sprints they came from, or to the backlog.',
        'cta_label': 'Open the project',
        'page': 'home',
    },
}


@register_handler
class DeliverySwitchedNotification(BaseNotification):
    event = NotificationEvent.PROJECT_DELIVERY_SWITCHED
    category = NotificationCategory.SPRINTS

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        urls = ProjectUrls.for_context(context)
        words = cls._words(context)
        return {
            'title': words['headline'].format(project=cls._name(urls)),
            'body': words['body'],
            'action_url': getattr(urls, words['page'])(),
        }

    def render(self) -> NotificationPayload:
        receipt = self.receipt
        html = render_to_string(
            'notifications/email/project_delivery_switched.html',
            {
                'user': self.user,
                'headline': receipt.title,
                'body': receipt.body,
                'cta_url': receipt.action_url,
                'cta_label': self._words(self.context)['cta_label'],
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
    def _words(context: dict[str, Any]) -> dict[str, str]:
        return WORDS.get(context.get('delivery_mode'), WORDS[DeliveryMode.SPRINT])

    @staticmethod
    def _name(urls: ProjectUrls) -> str:
        return getattr(urls.project, 'name', '') or 'Your project'
