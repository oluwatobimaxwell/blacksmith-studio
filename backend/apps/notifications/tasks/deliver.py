"""`deliver_notification` Celery task — drains a single receipt to
its enabled channels.

The dispatcher queues one of these per `NotificationReceipt.create`.
The worker resolves the handler, renders the payload, gates the
email channel on the user's preferences, and fans out. In-app
delivery is unconditional (the row already exists).

Idempotent: if `email_dispatched_at` is already stamped the email
channel no-ops, so a Celery retry can't double-send.
"""

from __future__ import annotations

import logging

from celery import shared_task

logger = logging.getLogger(__name__)


@shared_task(
    name='notifications.deliver_notification',
    bind=True,
    max_retries=3,
    default_retry_delay=30,
    retry_backoff=True,
    retry_backoff_max=600,
    ignore_result=True,
)
def deliver_notification(self, receipt_id: str, *, unread_check: bool = False) -> dict[str, str]:
    from apps.realtime_v2.presence import Presence

    from apps.notifications.channels import EmailChannel, InAppChannel
    from apps.notifications.handlers import get_handler_class
    from apps.notifications.handlers.registry import UnregisteredNotificationError
    from apps.notifications.models import NotificationPreference, NotificationReceipt

    receipt = NotificationReceipt.objects.filter(pk=receipt_id).first()
    if receipt is None:
        logger.info('deliver_notification: receipt %s vanished', receipt_id)
        return {'status': 'vanished'}

    try:
        handler_cls = get_handler_class(receipt.event_kind)
    except UnregisteredNotificationError:
        logger.warning(
            'deliver_notification: no handler for event=%s receipt=%s',
            receipt.event_kind, receipt_id,
        )
        return {'status': 'no_handler'}

    handler = handler_cls(receipt)
    payload = handler.render()

    # In-app is always on — the row IS the inbox.
    InAppChannel().deliver(receipt=receipt, payload=payload)

    # Some events are in-app only (DOC_PUBLISHED, CALL_ENDED_SUMMARY) —
    # skip the email channel entirely so they live in the inbox without
    # crowding the user's mailbox.
    if not getattr(handler_cls, 'email_eligible', True):
        return {'status': 'in_app_only'}

    # Auth-grade events (verify, reset, new-device) ship regardless
    # of the user's preference — the user can't mute security.
    bypass = getattr(handler_cls, 'bypass_preferences', False)
    if bypass:
        try:
            EmailChannel().deliver(receipt=receipt, payload=payload)
        except Exception as exc:  # noqa: BLE001
            raise self.retry(exc=exc)
        return {'status': 'delivered', 'receipt_id': receipt_id}

    # Told in the bell and the browser first; the email follows only if it goes unread while they are away.
    later = getattr(handler_cls, 'email_when_unread_after', None)
    if later is not None and not unread_check:
        deliver_notification.apply_async(
            args=[receipt_id], kwargs={'unread_check': True}, countdown=later.total_seconds(),
        )
        return {'status': 'email_later'}
    if unread_check and receipt.read_at is not None:
        return {'status': 'read'}
    if unread_check and Presence.is_here(receipt.user_id):
        return {'status': 'here'}

    # Email gates on the user's per-category preference.
    email_enabled = NotificationPreference.email_enabled_for(
        user=receipt.user, category=str(handler_cls.category),
    )
    if not email_enabled:
        logger.info(
            'deliver_notification: email muted by preference: '
            'user=%s category=%s', receipt.user_id, handler_cls.category,
        )
        return {'status': 'in_app_only'}

    try:
        EmailChannel().deliver(receipt=receipt, payload=payload)
    except Exception as exc:  # noqa: BLE001 — Brevo can raise anything
        # The channel already stamped `email_failed_at`. Retry the
        # task so a transient SMTP blip recovers on its own; after
        # max_retries the receipt sits with the failure stamp for
        # later audit.
        raise self.retry(exc=exc)

    return {'status': 'delivered', 'receipt_id': receipt_id}
