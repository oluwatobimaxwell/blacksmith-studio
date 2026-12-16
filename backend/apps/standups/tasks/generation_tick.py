"""`standups.generation_tick` — hourly beat entry for overnight summary
generation.

Fires every hour; does almost nothing most of the time. It asks the
scheduler for the orgs whose local clock currently reads the generation
hour (~02:00) and fans out one lightweight planner task per org. The
heavy work happens downstream on the dedicated `standups` queue, so this
tick returns in milliseconds even for a large fleet.
"""

from __future__ import annotations

import logging

from celery import shared_task
from django.conf import settings
from django.utils import timezone

logger = logging.getLogger(__name__)


@shared_task(name='standups.generation_tick', ignore_result=True)
def generation_tick() -> dict[str, int | str]:
    if not settings.STANDUPS_ENABLED:
        return {'skipped': 'disabled'}

    from apps.standups.services import StandupScheduler
    from apps.standups.tasks.plan_org_generation import plan_org_generation

    now = timezone.now()
    org_ids = (
        StandupScheduler()
        .due_organizations(now=now, target_hour=settings.STANDUPS_GENERATION_HOUR)
        .values_list('id', flat=True)
    )
    dispatched = 0
    for org_id in org_ids.iterator():
        plan_org_generation.delay(str(org_id))
        dispatched += 1
    return {'orgs_dispatched': dispatched}
