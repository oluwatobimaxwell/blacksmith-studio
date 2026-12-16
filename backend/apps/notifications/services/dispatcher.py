"""`NotificationDispatcher` — the only public way to emit a
notification.

Synchronous on the request path: write a `NotificationReceipt`
inside the triggering transaction, pre-render `title`/`body` so the
inbox is immediately consistent, and queue a Celery task to deliver
the email. Idempotent on duplicates: a re-fire with the same
(user, event_kind, subject_id) reuses the existing receipt.

The Celery side lives in `tasks.deliver_notification` — keeping
dispatch lean means a Stripe webhook handler / request handler
returns in milliseconds even when Brevo is slow.
"""

from __future__ import annotations

import logging
import uuid
from typing import Any

from django.db import IntegrityError, transaction

from apps.users.models import CustomUser

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers import (
    UnregisteredNotificationError,
    get_handler_class,
)
from apps.notifications.models import NotificationReceipt
from apps.notifications.services.notice_events import NoticeEvents

logger = logging.getLogger(__name__)


def _json_safe(value: Any) -> Any:
    """Coerce common non-JSON-serializable types (UUID, set, tuple)
    so dispatchers can hand us model PKs without ceremony. The
    receipt's `context` is a JSONField — anything we can't
    serialize would otherwise crash the save."""
    if isinstance(value, uuid.UUID):
        return str(value)
    if isinstance(value, dict):
        return {k: _json_safe(v) for k, v in value.items()}
    if isinstance(value, (list, tuple, set, frozenset)):
        return [_json_safe(v) for v in value]
    return value


class NotificationDispatcher:
    """Single entry-point. Domain code never reaches for the
    Celery task or the receipt model directly."""

    def dispatch(
        self,
        *,
        user: CustomUser,
        event: NotificationEvent,
        subject_id: str = '',
        context: dict[str, Any] | None = None,
    ) -> NotificationReceipt | None:
        """Write the receipt + queue delivery. Returns the receipt
        when this dispatch did the writing, or `None` when a prior
        receipt already covered this `(user, event, subject_id)`
        natural dedupe key — caller treats both as success."""
        from apps.users.services import LeavingAccounts

        # Someone who asked for their account to be deleted gets nothing more, in-app or by email.
        if LeavingAccounts.is_leaving(user):
            return None

        ctx: dict[str, Any] = _json_safe(dict(context or {}))

        try:
            handler_cls = get_handler_class(str(event))
        except UnregisteredNotificationError:
            logger.warning(
                'notification dispatched without a handler — skipping: '
                'event=%s user=%s', event, user.email,
            )
            return None

        # Prerender runs synchronously inside the triggering request
        # — a bug here MUST NOT crash the originating flow. Fall back
        # to an empty receipt so the audit row still lands; the
        # delivery worker will re-render fresh values anyway.
        try:
            prerendered = handler_cls.prerender(user=user, context=ctx)
        except Exception:  # noqa: BLE001 — handler bug shouldn't kill caller
            logger.exception(
                'notification prerender raised — falling back to empty: '
                'event=%s user=%s', event, user.email,
            )
            prerendered = {}
        title = (prerendered.get('title') or str(event))[:200]
        body = prerendered.get('body') or ''
        action_url = (prerendered.get('action_url') or '')[:500]

        try:
            with transaction.atomic():
                receipt = NotificationReceipt.objects.create(
                    user=user,
                    event_kind=str(event),
                    subject_id=subject_id or '',
                    context=ctx,
                    title=title,
                    body=body,
                    action_url=action_url,
                )
        except IntegrityError:
            # Duplicate (user, event, subject_id) — that's the
            # dedupe contract at work. Caller-facing it's still a
            # success.
            logger.info(
                'notification deduped: event=%s user=%s subject=%s',
                event, user.email, subject_id,
            )
            return None

        handler_cls.on_written(receipt)
        NoticeEvents.arrived(receipt)

        # Schedule delivery — the receipt is already visible in the
        # inbox; this just ships the email.
        from apps.notifications.tasks.deliver import deliver_notification
        deliver_notification.delay(str(receipt.id))
        return receipt
