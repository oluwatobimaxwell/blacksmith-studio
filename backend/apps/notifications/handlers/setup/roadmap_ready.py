"""`RoadmapReadyNotification` — one message for a road map put down.

A guided build's setup happens in a single pass: every sprint, every
ticket and every ceremony land in the same second. The per-ceremony
mail would be a dozen emails for one thing the apprentice did once, so
`RoadmapInstaller` silences those and sends this instead.

Context shape (from `RoadmapInstaller`):

    {
        'project_id':      '<uuid>',
        'blueprint_title': 'Clinic appointment booking',
        'sprint_count':    7,
        'task_count':      32,
    }
"""

from __future__ import annotations

from typing import Any

from django.template.loader import render_to_string

from apps.notifications.enums import NotificationCategory, NotificationEvent
from apps.notifications.utils.project_urls import ProjectUrls
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler


@register_handler
class RoadmapReadyNotification(BaseNotification):
    event = NotificationEvent.ROADMAP_READY
    category = NotificationCategory.SPRINTS

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        title = context.get('blueprint_title') or 'Your build'
        sprints = context.get('sprint_count') or 0
        return {
            'title': f'{title} is ready to start',
            'body': (
                f'{sprints} sprint{"s" if sprints != 1 else ""} are on '
                'your board with their tickets already written.'
            ),
            'action_url': cls._url(context),
        }

    def render(self) -> NotificationPayload:
        title = self.context.get('blueprint_title') or 'Your build'
        url = self._url(self.context)
        ctx = {
            'user': self.user,
            'first_name': (self.user.first_name or '').strip() or 'there',
            'blueprint_title': title,
            'cta_url': url,
            'cta_label': 'Open your board',
            'summary_rows': self._summary_rows(),
        }
        return NotificationPayload(
            email_subject=f'Your build is planned: {title}',
            email_html=render_to_string(
                'notifications/email/roadmap_ready.html', ctx,
            ),
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=url,
        )

    # ── internals ──────────────────────────────────────────────────

    @staticmethod
    def _url(context: dict[str, Any]) -> str:
        return ProjectUrls.for_context(context).home()

    def _summary_rows(self) -> list[dict]:
        rows: list[dict] = []
        title = self.context.get('blueprint_title')
        if title:
            rows.append({'label': 'Building', 'value': title, 'mono': False})
        sprints = self.context.get('sprint_count')
        if sprints:
            rows.append({
                'label': 'Sprints', 'value': str(sprints), 'mono': False,
            })
        tasks = self.context.get('task_count')
        if tasks:
            rows.append({
                'label': 'Tickets', 'value': str(tasks), 'mono': False,
            })
        return rows
