"""`TeamActivityDigestNotification` — the morning roll-up of what every
developer shipped across the workspace yesterday, now sent to every
teammate on the project rather than to managers only.

Context shape (from `deliver_org_digests`):

    {
        'date':            'YYYY-MM-DD',
        'org_id':          '<uuid>',
        'org_name':        'Acme',
        'developer_count': int,
        'rows': [
            {'developer_id', 'developer_name', 'project_id',
             'project_name', 'shipped', 'blocked', 'next_up',
             'stats_line'},
            …
        ],
    }

`next_up` rides along so a teammate can see what each person is picking
up and avoid colliding with it — it is claimed work, not a queue to
pull from. Unclaimed work lives in the digest's own section.

Deduped on `<org_id>:<date>`. The CTA lands on the org's team-projects
surface in the user app (the org-admin app is retired).
"""

from __future__ import annotations

from typing import Any

from django.template.loader import render_to_string

from apps.notifications.enums import NotificationCategory, NotificationEvent
from apps.notifications.utils.links import app_base
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler
from apps.notifications.handlers.standups.helpers import team_headline, team_lead_sentence


@register_handler
class TeamActivityDigestNotification(BaseNotification):
    event = NotificationEvent.TEAM_ACTIVITY_DIGEST
    category = NotificationCategory.REVIEWS_GROWTH
    # The roll-up is now a section of `MORNING_DIGEST`; this receipt
    # keeps the inbox entry (and its team-projects deep link) without
    # shipping a second email alongside the digest.
    email_eligible = False

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        headline = _headline(context)
        return {
            'title': headline,
            'body': _summary_sentence(context),
            'action_url': context.get('team_projects_url') or app_base(),
        }

    def render(self) -> NotificationPayload:
        headline = _headline(self.context)
        cta_url = self.context.get('team_projects_url') or app_base()
        html = render_to_string(
            'notifications/email/team_activity_digest.html',
            {
                'first_name': (self.user.first_name or '').strip() or 'there',
                'headline': headline,
                'org_name': self.context.get('org_name') or 'your team',
                'rows': self.context.get('rows') or [],
                'cta_url': cta_url,
                'cta_label': 'Open team projects',
                'site_url': self.context.get('site_url') or app_base(),
            },
        )
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=cta_url,
        )


def _headline(context: dict[str, Any]) -> str:
    return team_headline(context)


def _summary_sentence(context: dict[str, Any]) -> str:
    return (
        team_lead_sentence(context.get('rows') or [])
        or 'No developer activity to report.'
    )
