"""`TimezoneCohortService` — the local-hour cohorting that spreads the
overnight pipeline across 24 hourly waves."""

from __future__ import annotations

from datetime import datetime
from zoneinfo import ZoneInfo

from django.test import SimpleTestCase

from apps.standups.services.timezone_cohort_service import TimezoneCohortService


class TimezoneCohortServiceTests(SimpleTestCase):
    def setUp(self) -> None:
        self.service = TimezoneCohortService()
        # 07:00 UTC — 02:00 in New York (UTC-5, winter).
        self.now = datetime(2026, 1, 15, 7, 0, tzinfo=ZoneInfo('UTC'))

    def test_should_match_zone_whose_local_hour_equals_target(self) -> None:
        matched = self.service.zones_at_local_hour(
            now=self.now, target_hour=2,
            candidates=['America/New_York', 'Europe/London'],
        )
        self.assertEqual(matched, {'America/New_York'})

    def test_should_collapse_blank_timezone_to_utc(self) -> None:
        matched = self.service.zones_at_local_hour(
            now=self.now, target_hour=7, candidates=['', 'invalid/zone'],
        )
        self.assertEqual(matched, {'UTC'})

    def test_should_build_filter_that_matches_blank_rows_under_utc(self) -> None:
        clause = self.service.due_filter(
            now=self.now, target_hour=7, candidates=['', 'America/New_York'],
        )
        # UTC is in the cohort at 07:00 UTC, so blank-string rows are
        # swept in alongside the explicit 'UTC' bucket.
        self.assertIn(('timezone', ''), clause.children)

    def test_should_return_never_matching_filter_for_empty_cohort(self) -> None:
        clause = self.service.due_filter(
            now=self.now, target_hour=3, candidates=['America/New_York'],
        )
        self.assertEqual(clause.children, [('pk__in', [])])
