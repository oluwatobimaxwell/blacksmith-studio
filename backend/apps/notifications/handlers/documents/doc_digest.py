"""`DocDigestNotification` — daily morning email of docs unread for
≥ 24h. Same pattern as `DM_UNREAD_DIGEST`: per-user, deduped on the
day's date string."""

from __future__ import annotations

from typing import Any

from django.template.loader import render_to_string

from apps.notifications.enums import NotificationCategory
from apps.notifications.enums import NotificationEvent
from apps.notifications.utils.project_urls import ProjectUrls
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler


@register_handler
class DocDigestNotification(BaseNotification):
    event = NotificationEvent.DOC_DIGEST
    category = NotificationCategory.DOCS
    # Folded into `MORNING_DIGEST` — in-app receipt only, no email of
    # its own. See `MorningDigestNotification`.
    email_eligible = False

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        rows = context.get('rows') or []
        total = int(context.get('total_unread') or len(rows))
        cta = _cta_url(context)
        if total <= 0 or not rows:
            return {
                'title': 'No new docs',
                'body': 'Your docs panel is up to date.',
                'action_url': cta,
            }
        title = (
            f'{total} doc{"" if total == 1 else "s"} waiting for you'
        )
        body = _summary_sentence(rows)
        return {
            'title': title,
            'body': body,
            'action_url': cta,
        }

    def render(self) -> NotificationPayload:
        first = (self.user.first_name or '').strip() or 'there'
        rows = self.context.get('rows') or []
        total = int(self.context.get('total_unread') or len(rows))
        cta = _cta_url(self.context)
        headline = (
            f'{total} doc{"" if total == 1 else "s"} waiting'
            if total
            else 'No new docs'
        )

        ctx = {
            'user': self.user,
            'first_name': first,
            'rows': rows,
            'total_unread': total,
            'headline': headline,
            'cta_url': cta,
            'cta_label': 'Open the docs panel',
        }
        html = render_to_string('notifications/email/doc_digest.html', ctx)
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=cta,
        )


def _summary_sentence(rows: list[dict]) -> str:
    """Build inbox-preview sentence: "the EM shared goals. Tunde
    posted requirements." Caps at three; the rest fold into a count."""
    pieces: list[str] = []
    for row in rows[:3]:
        agent = row.get('agent_label') or 'A teammate'
        kind = (row.get('kind_label') or 'a doc').lower()
        pieces.append(f'{agent} shared {kind}.')
    extra = len(rows) - 3
    if extra > 0:
        pieces.append(
            f'Plus {extra} more in the docs panel.',
        )
    return ' '.join(pieces) or 'New docs are waiting for you.'


def _cta_url(context: dict[str, Any]) -> str:
    """Best-effort CTA. Most users have a single active project, so
    the digest's CTA targets the docs index for the most-represented
    project in the digest. Falls back to the first row's project."""
    rows = context.get('rows') or []
    project_id = ''
    if rows:
        project_id = str(rows[0].get('project_id') or '')
    return ProjectUrls.for_id(project_id).documents()
