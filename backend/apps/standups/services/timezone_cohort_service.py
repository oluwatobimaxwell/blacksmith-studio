"""`TimezoneCohortService` — maps "it is local hour H somewhere" to the
set of stored timezones for which that is true right now.

The overnight pipeline runs as an hourly beat tick rather than a single
nightly job on purpose: each hour it processes only the cohort whose
local clock reads the target hour (~02:00 for generation, ~07:00 for
delivery). A fleet spread across the globe is therefore drained in 24
hourly waves instead of one thundering spike — the whole reason this
scales without a dedicated scheduling table.

The service is pure (no DB, no clock of its own — `now` is injected) so
it is trivially unit-testable against fixed instants.
"""

from __future__ import annotations

from datetime import datetime
from typing import Iterable

from django.db.models import Q

from utils.timezones import DEFAULT_TIMEZONE, normalize_zone_name, resolve_zone


class TimezoneCohortService:
    def zones_at_local_hour(
        self,
        *,
        now: datetime,
        target_hour: int,
        candidates: Iterable[str],
    ) -> set[str]:
        """Canonical timezone names (blanks collapsed to `'UTC'`) among
        `candidates` whose local time at `now` falls on `target_hour`."""
        matched: set[str] = set()
        for raw in candidates:
            name = normalize_zone_name(raw)
            if now.astimezone(resolve_zone(name)).hour == target_hour:
                matched.add(name)
        return matched

    def due_filter(
        self,
        *,
        now: datetime,
        target_hour: int,
        candidates: Iterable[str],
        field: str = 'timezone',
    ) -> Q:
        """A `Q` selecting rows whose `field` is a timezone currently at
        `target_hour`. Blank timezones bucket under UTC, so when UTC is
        in the cohort the filter also matches empty-string rows. Returns
        a never-matching `Q` when the cohort is empty so callers can pass
        it straight to `.filter(...)`."""
        matched = self.zones_at_local_hour(
            now=now, target_hour=target_hour, candidates=candidates,
        )
        if not matched:
            return Q(pk__in=[])
        clause = Q(**{f'{field}__in': matched})
        if DEFAULT_TIMEZONE in matched:
            clause |= Q(**{field: ''})
        return clause
