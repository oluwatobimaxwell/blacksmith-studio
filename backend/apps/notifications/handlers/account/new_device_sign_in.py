"""`NewDeviceSignInNotification` — auth-grade. Fires when login lands
from a device fingerprint we haven't seen before.

Trigger is scaffold-only today: device-fingerprint tracking doesn't
exist in the user/login pipeline. When it does, the receiver should
call:

    NotificationDispatcher().dispatch(
        user=user,
        event=NotificationEvent.NEW_DEVICE_SIGN_IN,
        subject_id=f'{user.id}:{fingerprint}',
        context={
            'user_id': str(user.id),
            'device_label': '<browser> on <os>',
            'location':     'City, Country',
            'when':         iso_timestamp,
        },
    )

Email is non-muteable — security.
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
class NewDeviceSignInNotification(BaseNotification):
    event = NotificationEvent.NEW_DEVICE_SIGN_IN
    category = NotificationCategory.ACCOUNT
    bypass_preferences = True

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        device = context.get('device_label') or 'a new device'
        return {
            'title': f'New sign-in on {device}',
            'body': (
                "If this was you, no action needed. If it wasn't, "
                'change your password right away.'
            ),
            'action_url': f'{app_base()}/settings/security',
        }

    def render(self) -> NotificationPayload:
        first = (self.user.first_name or '').strip() or 'there'
        device = self.context.get('device_label') or 'a new device'
        location = self.context.get('location') or ''
        when = self.context.get('when') or ''
        url = f'{app_base()}/settings/security'
        headline = f'New sign-in on {device}'

        ctx = {
            'user': self.user,
            'first_name': first,
            'device_label': device,
            'location': location,
            'when': when,
            'headline': headline,
            'cta_url': url,
            'cta_label': 'Review your sessions',
            'summary_rows': _summary_rows(device, location, when),
        }
        html = render_to_string(
            'notifications/email/new_device_sign_in.html', ctx,
        )
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=url,
        )


def _summary_rows(device: str, location: str, when: str) -> list[dict]:
    rows: list[dict] = [
        {'label': 'Device', 'value': device, 'mono': False},
    ]
    if location:
        rows.append({'label': 'Location', 'value': location, 'mono': False})
    if when:
        rows.append({'label': 'When', 'value': when, 'mono': True})
    return rows
