"""`DailySummaryService` — writes one project's developer summaries for
one local day.

The single unit of the nightly fan-out: a Celery child task calls
`summarize_project_day(project, day)` for exactly one project, keeping
each task small, retryable, and idempotent. The service resolves the
local day to a UTC window using the org's timezone, collects the
activity, summarizes each developer who did something, and upserts one
`DeveloperDailySummary` per developer.

Idempotency lives in the DB: the upsert keys on
`(project, user, summary_date)`, so a redelivered task overwrites its
own row rather than duplicating it.
"""

from __future__ import annotations

import logging

from django.db import transaction

from utils.timezones import day_bounds_utc

from apps.standups.models import DeveloperDailySummary
from apps.standups.services.activity_collector import ActivityCollector, DeveloperActivity
from apps.standups.services.summary import DeveloperActivitySummarizer

logger = logging.getLogger(__name__)


class DailySummaryService:
    def __init__(
        self,
        *,
        collector: ActivityCollector | None = None,
        summarizer: DeveloperActivitySummarizer | None = None,
    ) -> None:
        self._collector = collector or ActivityCollector()
        self._summarizer = summarizer or DeveloperActivitySummarizer()

    def summarize_project_day(self, *, project, summary_date) -> int:
        """Generate and persist summaries for `project` on the local
        calendar day `summary_date`. Returns the number of developer
        rows written (skips developers with no activity or whose org is
        out of credits)."""
        start, end = day_bounds_utc(summary_date, project.organization.timezone)
        activities = self._collector.collect(project=project, start=start, end=end)

        written = 0
        for activity in activities:
            if activity.is_empty:
                continue
            if self._summarize_one(activity, summary_date):
                written += 1
        return written

    def _summarize_one(
        self, activity: DeveloperActivity, summary_date,
    ) -> bool:
        from apps.ai.framework.models.providers.base import ProviderUnavailableError

        try:
            draft = self._summarizer.summarize(activity)
        except ProviderUnavailableError:
            # Transient (5xx / timeout). Let it propagate so the Celery
            # task autoretries the whole project — the upsert makes
            # already-written developers safe to redo.
            raise
        except Exception:
            # A permanent failure for THIS developer (e.g. an unparseable
            # response) must not abort the project's other developers.
            logger.exception(
                'daily summary failed: project=%s user=%s date=%s',
                activity.project.id, activity.user.id, summary_date,
            )
            return False
        if draft is None:
            return False
        self._persist(activity, summary_date, draft)
        return True

    @transaction.atomic
    def _persist(self, activity: DeveloperActivity, summary_date, draft) -> None:
        DeveloperDailySummary.objects.update_or_create(
            project=activity.project,
            user=activity.user,
            summary_date=summary_date,
            defaults={
                'organization': activity.project.organization,
                'shipped': draft.shipped,
                'blocked': draft.blocked,
                'next_up': draft.next_up,
                'source_stats': activity.source_stats(),
                'developer_level': self._developer_level(activity),
                'generated_by_agent': self._summarizer.agent_slug,
                'generated_by_model': self._summarizer.model_id,
            },
        )

    @staticmethod
    def _developer_level(activity: DeveloperActivity) -> int:
        """Snapshot the member's own current level, not the project's
        calibration reference. `Project.level` is set once at owner
        acceptance and never moves — snapshotting it means every day's
        row on a project stores the same number and the admin arc
        renders flat. `ProjectMembership.level` is the per-user tail
        moved by `Result` stamps, so it's the honest read of what the
        member was operating at when the day was summarised.

        Falls back to `Project.level` when there's no active
        membership row (should never happen for a member with recorded
        activity, but keeps the row valid if the roster shifts
        mid-day)."""
        from apps.projects.models import ProjectMembership

        level = (
            ProjectMembership.objects
            .active()
            .filter(project=activity.project, user=activity.user)
            .values_list('level', flat=True)
            .first()
        )
        return level if level is not None else activity.project.level
