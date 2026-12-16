"""Shared base for audit-only handlers (Phase 9 legacy fold).

These events have existing direct email senders (`apps.billing.emails`,
`apps.organizations.emails`) that keep shipping the actual email. The
notifications fold writes a `NotificationReceipt` for inbox visibility
and audit trail — `email_eligible=False` keeps the dispatcher from
re-sending and creating a double-email.

Subclasses set `event` + `category` and override `prerender()` only.
"""

from __future__ import annotations

from typing import Any, ClassVar

from apps.notifications.enums import NotificationCategory
from apps.notifications.enums import NotificationEvent
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.handlers.base import BaseNotification


class AuditOnlyNotification(BaseNotification):
    """Audit-only handler. Subclasses implement `prerender()` for the
    inbox row; `render()` returns the stored values unchanged so the
    in-app channel has what it needs without a template."""

    event: ClassVar[NotificationEvent]
    category: ClassVar[NotificationCategory]
    email_eligible: ClassVar[bool] = False

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        raise NotImplementedError

    def render(self) -> NotificationPayload:
        return NotificationPayload(
            email_subject=self.receipt.title,
            email_html='',
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=self.receipt.action_url,
        )
