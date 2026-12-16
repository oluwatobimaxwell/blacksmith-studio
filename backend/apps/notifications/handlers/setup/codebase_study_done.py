"""Retired. Nothing emits `codebase_study_done` any more.

Building a sandbox is a clone that takes seconds, so there is nothing
worth telling anyone about when it lands — the setup step and the
banner both show it directly. What used to fire this was the LLM pass
that wrote a narrative about the repository, which no longer exists.

Kept only so a receipt written before the change still resolves a
handler at delivery time (`tasks/deliver.py` looks one up by
`event_kind`). Safe to delete once no unsent receipt carries this
kind.
"""

from __future__ import annotations

from typing import Any

from apps.notifications.enums import NotificationCategory
from apps.notifications.enums import NotificationEvent
from apps.notifications.utils.project_urls import ProjectUrls
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler


@register_handler
class CodebaseStudyDoneNotification(BaseNotification):
    event = NotificationEvent.CODEBASE_STUDY_DONE
    category = NotificationCategory.SPRINTS
    email_eligible = False

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        who = (context.get('triggered_by_name') or '').strip()
        body = (
            f'{who} refreshed the codebase study. Open the project to '
            'see the updated narrative.'
            if who
            else (
                'The team finished orienting on your repo. Open the '
                'project to see the narrative and pick up planning.'
            )
        )
        return {
            'title': 'Codebase study complete',
            'body': body,
            'action_url': ProjectUrls.for_context(context).home(),
        }

    def render(self) -> NotificationPayload:
        return NotificationPayload(
            email_subject=self.receipt.title,
            email_html='',
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=self.receipt.action_url,
        )
