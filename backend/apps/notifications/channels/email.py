"""`EmailChannel` — ships the payload as a multipart email.

Backed by Django's `EmailMultiAlternatives` so we send HTML with a
plain-text alternative. The transport itself is configured via
`EMAIL_BACKEND` — dev uses Django's console backend, prod points at
Brevo's SMTP relay (see `config/settings/base/email.py`). Swapping
to a different provider is a settings change, not a code change.

Idempotent: if the receipt already has `email_dispatched_at`, the
channel no-ops. Re-delivery attempts after a Celery retry won't
double-send.
"""

from __future__ import annotations

import logging

from django.core.mail import EmailMultiAlternatives
from django.utils import timezone

from utils.email_text import EmailText

from apps.notifications.emails.email_product import EmailProduct
from apps.notifications.models import NotificationReceipt
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.channels.base import NotificationChannel

logger = logging.getLogger(__name__)


class EmailChannel(NotificationChannel):
    def deliver(
        self,
        *,
        receipt: NotificationReceipt,
        payload: NotificationPayload,
    ) -> None:
        if receipt.email_dispatched_at is not None:
            return
        to = receipt.user.email
        if not to:
            self._stamp_failure(receipt, 'recipient has no email address')
            return

        message = EmailMultiAlternatives(
            subject=payload.email_subject,
            body=payload.email_text or EmailText.from_html(payload.email_html),
            from_email=EmailProduct.opening(payload.action_url).sender,
            to=[to],
        )
        message.attach_alternative(payload.email_html, 'text/html')

        try:
            message.send(fail_silently=False)
        except Exception as exc:  # noqa: BLE001 — Brevo / SMTP can raise anything
            self._stamp_failure(receipt, str(exc))
            logger.warning(
                'notification email failed: receipt=%s event=%s err=%s',
                receipt.id, receipt.event_kind, exc,
            )
            raise

        NotificationReceipt.objects.filter(pk=receipt.pk).update(
            email_dispatched_at=timezone.now(),
            email_failed_at=None,
            email_error='',
        )

    @staticmethod
    def _stamp_failure(receipt: NotificationReceipt, reason: str) -> None:
        NotificationReceipt.objects.filter(pk=receipt.pk).update(
            email_failed_at=timezone.now(),
            email_error=reason[:1000],
        )
