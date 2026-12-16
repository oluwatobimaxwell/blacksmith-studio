"""`PasswordResetNotification` — auth-grade. Mirrors Firebase's
password reset email.

Firebase actually delivers the link. We dispatch this event so the
user has an inbox receipt + we have an audit trail. When Firebase
delivery is wired (`apps/users/views/password.py` TODOs), call:

    NotificationDispatcher().dispatch(
        user=user,
        event=NotificationEvent.PASSWORD_RESET,
        subject_id=f'{user.id}:{round(now_ts // 3600)}',
        context={
            'user_id': str(user.id),
            'reset_url': '<firebase-emitted link>',
        },
    )

Email is non-muteable — account recovery.
"""

from __future__ import annotations

from typing import Any

from django.template.loader import render_to_string

from apps.notifications.enums import NotificationCategory
from apps.notifications.enums import NotificationEvent
from apps.notifications.utils.links import app_base
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler


@register_handler
class PasswordResetNotification(BaseNotification):
    event = NotificationEvent.PASSWORD_RESET
    category = NotificationCategory.ACCOUNT
    bypass_preferences = True

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        return {
            'title': 'Reset your password',
            'body': (
                'Use the link in your inbox to set a new password. '
                'The link expires after one hour.'
            ),
            'action_url': context.get('reset_url') or app_base(),
        }

    def render(self) -> NotificationPayload:
        first = (self.user.first_name or '').strip() or 'there'
        url = self.context.get('reset_url') or app_base()
        headline = 'Reset your password'

        ctx = {
            'user': self.user,
            'first_name': first,
            'headline': headline,
            'cta_url': url,
            'cta_label': 'Reset password',
        }
        html = render_to_string(
            'notifications/email/password_reset.html', ctx,
        )
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=url,
        )
