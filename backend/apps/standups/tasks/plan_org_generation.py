"""`standups.plan_org_generation` — fans one org's active projects out
into per-project summary tasks.

Kept separate from the tick so the per-org page-and-enqueue work is
itself parallelised across the default worker pool, and so a slow org
(many projects) can't hold up dispatching the rest of the cohort. Each
child is enqueued with a random countdown so a big org's LLM calls
smear across the hour rather than landing at once.
"""

from __future__ import annotations

import random

from celery import shared_task
from django.conf import settings

from apps.projects.models import ProjectStatus, SetupStatus


@shared_task(name='standups.plan_org_generation', ignore_result=True)
def plan_org_generation(org_id: str) -> dict[str, int | str]:
    from apps.organizations.models import Organization
    from apps.projects.models import Project

    from apps.standups.services import StandupScheduler
    from apps.standups.tasks.summarize_project_day import summarize_project_day

    org = Organization.objects.active().filter(pk=org_id).first()
    if org is None:
        return {'status': 'missing_org'}

    summary_date = StandupScheduler.covered_day(
        org=org, now=_now(),
    ).isoformat()
    project_ids = Project.objects.live_for(org).values_list('id', flat=True)
    dispatched = 0
    for project_id in project_ids.iterator():
        summarize_project_day.apply_async(
            args=[str(project_id), summary_date],
            countdown=random.randint(0, settings.STANDUPS_JITTER_SECONDS),
        )
        dispatched += 1
    return {'org': org_id, 'projects_dispatched': dispatched}


def _now():
    from django.utils import timezone

    return timezone.now()
