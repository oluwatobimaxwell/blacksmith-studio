"""`StandupScheduler` — resolves which organizations an hourly tick
should act on, and the local day it covers.

Both the generation tick (~02:00 local) and the delivery tick (~07:00
local) share this cohorting: each fires hourly and asks the scheduler
for the orgs whose local clock currently reads the target hour. That is
the whole load-spreading strategy — a global fleet drains across 24
hourly waves instead of one spike.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta

from django.db.models import QuerySet

from apps.organizations.models import Organization
from utils.timezones import local_date

from apps.standups.services.timezone_cohort_service import TimezoneCohortService


class StandupScheduler:
    def __init__(self, *, cohort: TimezoneCohortService | None = None) -> None:
        self._cohort = cohort or TimezoneCohortService()

    def due_organizations(
        self, *, now: datetime, target_hour: int,
    ) -> QuerySet[Organization]:
        """Active orgs whose local time at `now` is `target_hour`."""
        active = Organization.objects.active()
        candidates = list(active.values_list('timezone', flat=True).distinct())
        clause = self._cohort.due_filter(
            now=now, target_hour=target_hour, candidates=candidates,
        )
        return active.filter(clause)

    @staticmethod
    def is_weekend(*, org: Organization, now: datetime) -> bool:
        """Saturday or Sunday on the org's own clock."""
        return local_date(now, org.timezone).weekday() >= 5

    @staticmethod
    def covered_day(*, org: Organization, now: datetime) -> date:
        """The local day a generation run at `now` summarizes — the day
        that just ended in the org's timezone (yesterday-local)."""
        return local_date(now, org.timezone) - timedelta(days=1)
