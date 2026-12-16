"""`DocPublishedNotification` — in-app only. Fires the first time
an agent publishes (or substantively re-publishes) a project doc.

Subsequent edits to the same doc dedupe via `subject_id = doc.id`,
so this is "doc N exists" rather than "doc N changed again."

Context shape (from `DocPublished.notify`):

    {
        'document_id':           '<uuid>',
        'project_id':            '<uuid>',
        'kind':                  'goals',
        'title':                 'Project goals',
        'created_by_agent_slug': 'adaeze',
    }
"""

from __future__ import annotations

from typing import Any

from apps.notifications.enums import NotificationCategory
from apps.notifications.enums import NotificationEvent
from apps.notifications.utils.project_urls import ProjectUrls
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler
from apps.notifications.handlers.documents.helpers import agent_display, doc_kind_label


@register_handler
class DocPublishedNotification(BaseNotification):
    event = NotificationEvent.DOC_PUBLISHED
    category = NotificationCategory.DOCS
    # In-app only per spec — every doc edit doesn't warrant an email,
    # and the daily digest covers the email side.
    email_eligible = False

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        agent = agent_display(context.get('created_by_agent_slug') or '')
        kind = doc_kind_label(context.get('kind') or '')
        title = context.get('title') or kind
        return {
            'title': f'{agent} published {kind.lower()}',
            'body': f'"{title}" is ready to read in the docs panel.',
            'action_url': ProjectUrls.for_context(context).document(
                context.get('document_id'),
            ),
        }

    def render(self) -> NotificationPayload:
        # In-app only, but the channel still asks us for a payload.
        # Return the prerendered values so InAppChannel has the row
        # context it needs without touching templates.
        return NotificationPayload(
            email_subject=self.receipt.title,
            email_html='',
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=self.receipt.action_url,
        )
