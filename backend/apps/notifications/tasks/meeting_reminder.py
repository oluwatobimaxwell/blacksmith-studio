"""`send_meeting_reminder_15m` Celery task — dispatched as an ETA at
meeting-creation time for 15 minutes before `scheduled_at`.

At fire-time, double-checks the call is still scheduled and the start
time hasn't already passed (idempotent on cancellation / reschedule).
The dispatcher's per-(user, event, call_id) uniqueness guarantees a
duplicate task won't queue a second receipt.
"""

from __future__ import annotations

import logging
from datetime import timedelta

from celery import shared_task
from django.utils import timezone

logger = logging.getLogger(__name__)


@shared_task(
    name='notifications.send_meeting_reminder_15m',
    bind=True,
    max_retries=3,
    default_retry_delay=30,
    retry_backoff=True,
    ignore_result=True,
)
def send_meeting_reminder_15m(self, call_id: str) -> dict[str, str]:
    from apps.ai.models import Call, CallStatus

    from apps.notifications.enums import NotificationEvent
    from apps.notifications.services import NotificationService
    from apps.notifications.utils import project_notification_context

    call = (
        Call.objects
        .filter(pk=call_id)
        .select_related('user', 'project')
        .first()
    )
    if call is None:
        return {'status': 'vanished'}
    if call.status != CallStatus.SCHEDULED:
        return {'status': 'not_scheduled'}
    if call.user_id is None:
        return {'status': 'no_user'}
    if call.scheduled_at is None:
        return {'status': 'no_scheduled_at'}
    # The ETA can fire late (worker backlog); skip if start is already
    # in the past so users don't get "in 15 minutes" pings after the
    # meeting has begun or ended.
    if call.scheduled_at <= timezone.now():
        return {'status': 'already_started'}

    if call.project is None:
        return {'status': 'no_project'}
    NotificationService().notify(
        user=call.user,
        event=NotificationEvent.MEETING_REMINDER_15M,
        context=project_notification_context(
            call.project, call_id=str(call.id),
        ),
    )
    return {'status': 'queued', 'call_id': str(call_id)}


def schedule_meeting_reminder(call) -> None:
    """Queue the 15-minute reminder ETA for a freshly-scheduled call.

    Called from `CallService.schedule_call` after the row + roster
    land. Drops the ETA if the meeting is already inside the 15-minute
    window — no point queuing a task that should have fired already."""
    if call.scheduled_at is None:
        return
    eta = call.scheduled_at - timedelta(minutes=15)
    if eta <= timezone.now():
        return
    send_meeting_reminder_15m.apply_async(
        args=[str(call.id)], eta=eta,
    )
