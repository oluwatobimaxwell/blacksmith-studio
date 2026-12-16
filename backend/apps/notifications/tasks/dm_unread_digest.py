"""`dm_unread_digest_sweep` Celery task — the in-app receipt for agent
1:1 messages the user hasn't read.

The email folded into `MORNING_DIGEST` (the handler is
`email_eligible = False`), so this sweep exists to keep the inbox entry
— including for users outside a digest-eligible org. The unread rule
itself lives in `DmUnreadService`, shared with the digest.

Idempotent via `subject_id = '<YYYY-MM-DD>'` — running the sweep
twice the same day no-ops on the second run."""

from __future__ import annotations

import logging

from celery import shared_task
from django.utils import timezone

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.messaging.helpers import digest_subject_id
from apps.notifications.services import DmUnreadService, NotificationDispatcher

logger = logging.getLogger(__name__)


@shared_task(
    name='notifications.dm_unread_digest_sweep',
    ignore_result=True,
)
def dm_unread_digest_sweep() -> dict[str, int]:
    """Daily entry point. Returns counts for telemetry."""
    from apps.ai.models import ConversationKind, ConversationParticipant
    from apps.users.models import CustomUser

    now = timezone.now()
    today = digest_subject_id(now)

    # Limit work: only users who have at least one DM with a message
    # they may not have read. Pulls a small candidate set, then the
    # per-user pass filters precisely.
    candidate_ids = (
        ConversationParticipant.objects
        .filter(
            user__isnull=False,
            conversation__kind=ConversationKind.ONE_TO_ONE,
            conversation__last_message_at__isnull=False,
        )
        .values_list('user_id', flat=True)
        .distinct()
    )
    users = CustomUser.objects.filter(pk__in=candidate_ids)

    unread = DmUnreadService()
    dispatcher = NotificationDispatcher()
    sent = 0
    for user in users:
        rows = unread.rows_for(user)
        if not rows:
            continue
        dispatcher.dispatch(
            user=user,
            event=NotificationEvent.DM_UNREAD_DIGEST,
            subject_id=today,
            context={
                'date': today,
                'total_unread': sum(row['unread_count'] for row in rows),
                'rows': rows,
            },
        )
        sent += 1
    return {'users_notified': sent}
