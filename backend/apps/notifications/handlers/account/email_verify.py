"""`EmailVerifyNotification` — auth-grade. Mirrors Firebase's verify
email as an inbox + audit-log entry.

Firebase actually delivers the link. We dispatch this event so the
inbox shows "Verify your email" and the audit trail captures the
event. When Firebase delivery is wired (`apps/users/views/password.py`
TODOs), call:

    NotificationDispatcher().dispatch(
        user=user,
        event=NotificationEvent.EMAIL_VERIFY,
        subject_id=f'{user.id}:{round(now_ts // 3600)}',  # 1h debounce
        context={
            'user_id': str(user.id),
            'verify_url': '<firebase-emitted link>',
        },
    )

Email is non-muteable — access recovery.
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
class EmailVerifyNotification(BaseNotification):
    event = NotificationEvent.EMAIL_VERIFY
    category = NotificationCategory.ACCOUNT
    bypass_preferences = True

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        return {
            'title': 'Verify your email',
            'body': (
                'Click the link in your inbox to confirm your '
                'address — it keeps your account secure.'
            ),
            'action_url': context.get('verify_url') or app_base(),
        }

    def render(self) -> NotificationPayload:
        first = (self.user.first_name or '').strip() or 'there'
        url = self.context.get('verify_url') or app_base()
        headline = 'Verify your email address'

        ctx = {
            'user': self.user,
            'first_name': first,
            'headline': headline,
            'cta_url': url,
            'cta_label': 'Verify email',
        }
        html = render_to_string(
            'notifications/email/email_verify.html', ctx,
        )
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=url,
        )
