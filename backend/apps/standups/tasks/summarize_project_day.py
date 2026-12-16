"""`standups.summarize_project_day` — the leaf task: summarize one
project's developers for one local day.

Runs on the dedicated `standups` queue (a capped-concurrency worker) so
thousands of these draining at a few-at-a-time never starve the chat /
planning pool or stampede the LLM provider. Idempotent — the underlying
upsert keys on `(project, user, date)`, so `acks_late` redelivery or an
autoretry re-writes rather than duplicates.
"""

from __future__ import annotations

import logging
from datetime import date

from celery import shared_task

from apps.ai.framework.models.providers.base import ProviderUnavailableError

logger = logging.getLogger(__name__)


@shared_task(
    name='standups.summarize_project_day',
    queue='standups',
    ignore_result=True,
    autoretry_for=(ProviderUnavailableError,),
    retry_backoff=True,
    retry_backoff_max=300,
    max_retries=3,
    soft_time_limit=120,
    time_limit=180,
)
def summarize_project_day(
    project_id: str, summary_date_iso: str,
) -> dict[str, int | str]:
    from apps.projects.models import Project

    from apps.standups.services import DailySummaryService

    project = (
        Project.objects
        .select_related('organization')
        .filter(pk=project_id)
        .first()
    )
    if project is None:
        return {'status': 'missing_project'}

    written = DailySummaryService().summarize_project_day(
        project=project, summary_date=date.fromisoformat(summary_date_iso),
    )
    return {'project': project_id, 'summaries_written': written}
