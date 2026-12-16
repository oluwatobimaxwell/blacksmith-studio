"""`DmUnreadDigestNotification` — daily morning digest of unread
1:1 messages from agents.

Context shape (from `dm_unread_digest_sweep`):

    {
        'date':        'YYYY-MM-DD',
        'total_unread': int,
        'rows': [
            {
                'agent_label':     'Naledi',
                'agent_slug':      'naledi',
                'unread_count':    2,
                'preview':         'Last message preview…',
                'conversation_id': '<uuid>',
                'project_id':      '<uuid>' or '',
            },
            …
        ],
    }

One row per agent DM with at least one unread message. Receipt is
deduped on the date string so re-running the sweep mid-day is a
no-op."""

from __future__ import annotations

from typing import Any

from django.template.loader import render_to_string

from apps.notifications.enums import NotificationCategory
from apps.notifications.enums import NotificationEvent
from apps.notifications.utils.links import notifications_inbox_url
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler


@register_handler
class DmUnreadDigestNotification(BaseNotification):
    event = NotificationEvent.DM_UNREAD_DIGEST
    category = NotificationCategory.CHANNELS_DMS
    # The unread-DM section moved into `MORNING_DIGEST`; this receipt
    # stays for the in-app inbox so the entry keeps its own identity
    # and deep link, but it no longer ships its own email.
    email_eligible = False

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        total = int(context.get('total_unread') or 0)
        rows = context.get('rows') or []
        url = notifications_inbox_url()
        if total <= 0 or not rows:
            return {
                'title': 'No unread messages',
                'body': "You're caught up — nothing waiting in your DMs.",
                'action_url': url,
            }
        title = (
            f'{total} unread message{"" if total == 1 else "s"} '
            f'from {len(rows)} '
            f'{"agent" if len(rows) == 1 else "agents"}'
        )
        body = _summary_sentence(rows)
        return {
            'title': title,
            'body': body,
            'action_url': url,
        }

    def render(self) -> NotificationPayload:
        first = (self.user.first_name or '').strip() or 'there'
        rows = self.context.get('rows') or []
        total = int(self.context.get('total_unread') or 0)
        url = notifications_inbox_url()
        headline = (
            f'{total} unread message{"" if total == 1 else "s"} waiting'
            if total
            else "You're caught up"
        )

        ctx = {
            'user': self.user,
            'first_name': first,
            'rows': [_template_row(r) for r in rows],
            'total_unread': total,
            'headline': headline,
            'cta_url': url,
            'cta_label': 'Open inbox',
        }
        html = render_to_string(
            'notifications/email/dm_unread_digest.html', ctx,
        )
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=url,
        )


def _template_row(row: dict) -> dict:
    """Shape a sweep-produced row for the `_agent_list.html` partial.
    Preserves the original keys (agent_slug, conversation_id, etc.)
    while adding the `meta` line + count pill the partial expects."""
    count = int(row.get('unread_count') or 0)
    preview = (row.get('preview') or '').strip()
    out = dict(row)
    out['meta'] = preview
    out['pill'] = (
        f'{count} new' if count else ''
    )
    return out


def _summary_sentence(rows: list[dict]) -> str:
    """Build the inbox-preview sentence: "Naledi sent 2 messages.
    The EM sent 1." Caps at three named agents to keep things
    short; everyone else folds into a count."""
    pieces: list[str] = []
    for row in rows[:3]:
        label = row.get('agent_label') or row.get('agent_slug') or 'an agent'
        count = int(row.get('unread_count') or 0)
        if count <= 0:
            continue
        plural = '' if count == 1 else 's'
        pieces.append(f'{label} sent {count} message{plural}.')
    extra = len(rows) - 3
    if extra > 0:
        pieces.append(
            f'Plus {extra} more from other agents.',
        )
    return ' '.join(pieces) or 'New messages are waiting in your inbox.'
