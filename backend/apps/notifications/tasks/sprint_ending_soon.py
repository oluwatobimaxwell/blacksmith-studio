"""`sprint_ending_soon_sweep` Celery task — daily check for active
sprints whose `end_date` is tomorrow. Fires one
`SPRINT_ENDING_SOON` notification per matching sprint, idempotent
on the dispatcher's per-(user, event, sprint_id) uniqueness so
running the sweep multiple times on the same day won't double-send.
"""

from __future__ import annotations

import logging
from datetime import timedelta

from celery import shared_task
from django.utils import timezone

logger = logging.getLogger(__name__)


@shared_task(
    name='notifications.sprint_ending_soon_sweep',
    ignore_result=True,
)
def sprint_ending_soon_sweep() -> dict[str, int]:
    from apps.sprints.models import Sprint, SprintStatus

    from apps.notifications.enums import NotificationEvent
    from apps.notifications.services import NotificationService

    target_date = timezone.now().date() + timedelta(days=1)
    sprints = (
        Sprint.objects
        .filter(status=SprintStatus.ACTIVE, end_date=target_date)
        .select_related('project')
    )
    sent = 0
    for sprint in sprints:
        if sprint.project_id is None:
            continue
        # The deadline is shared context — fan to every active member,
        # not just the owner. Dispatcher dedupes per (user, event,
        # sprint_id) so the daily sweep stays idempotent.
        NotificationService().notify_project_members(
            project=sprint.project,
            event=NotificationEvent.SPRINT_ENDING_SOON,
            context={
                'project_id': sprint.project_id,
                'sprint_id': sprint.id,
            },
        )
        sent += 1
    return {'sprints_notified': sent}
