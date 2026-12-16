"""`AccountWelcomeNotification` — first-login welcome.

One-shot per user: `subject_id = str(user.id)`, so subsequent logins
hit the unique constraint and no-op.

Context shape (from the login signal receiver):

    {
        'user_id': '<uuid>',
    }
"""

from __future__ import annotations

from typing import Any

from django.template.loader import render_to_string

from apps.ai.agent_registry import agent_registry
from apps.notifications.emails.email_product import EmailProduct
from apps.notifications.enums import NotificationCategory
from apps.notifications.enums import NotificationEvent
from apps.notifications.utils.links import app_base
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler


@register_handler
class AccountWelcomeNotification(BaseNotification):
    event = NotificationEvent.ACCOUNT_WELCOME
    category = NotificationCategory.ACCOUNT
    # Welcome email ships even if every preference is muted — it's a
    # one-shot account event, not a marketing nudge.
    bypass_preferences = True

    @staticmethod
    def _headline(first: str) -> str:
        return f'Welcome to {EmailProduct.opening(app_base()).name}, {first}'

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        first = (user.first_name or '').strip() or 'there'
        return {
            'title': cls._headline(first),
            'body': (
                'Your workspace is ready. Spin up a project and the team '
                'will start drafting your first plan.'
            ),
            'action_url': app_base(),
        }

    def render(self) -> NotificationPayload:
        first = (self.user.first_name or '').strip() or 'there'
        url = app_base()
        headline = self._headline(first)

        ctx = {
            'user': self.user,
            'first_name': first,
            'headline': headline,
            'has_named_agents': bool(agent_registry.team),
            'cta_url': url,
            'cta_label': 'Start a project',
        }
        html = render_to_string(
            'notifications/email/account_welcome.html', ctx,
        )
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=url,
        )
