"""`StandupScheduler` — org cohort selection and the covered-day calc."""

from __future__ import annotations

from datetime import date, datetime
from zoneinfo import ZoneInfo

from django.test import TestCase

from apps.organizations.models import Organization
from apps.sprints.__tests__.factories import make_user

from apps.standups.services import StandupScheduler

UTC = ZoneInfo('UTC')


class StandupSchedulerTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user()
        self.scheduler = StandupScheduler()
        # 07:00 UTC → 02:00 in New York (winter), 07:00 in UTC.
        self.now = datetime(2026, 1, 15, 7, 0, tzinfo=UTC)

    def _org(self, slug: str, tz: str) -> Organization:
        return Organization.objects.create(
            name=slug, slug=slug, created_by=self.owner, timezone=tz,
        )

    def test_should_select_only_orgs_at_the_target_local_hour(self) -> None:
        due = self._org('acme', 'America/New_York')
        self._org('globex', 'Europe/London')
        result = self.scheduler.due_organizations(now=self.now, target_hour=2)
        self.assertEqual(list(result), [due])

    def test_should_treat_blank_timezone_as_utc(self) -> None:
        due = self._org('initech', '')
        result = self.scheduler.due_organizations(now=self.now, target_hour=7)
        self.assertIn(due, result)

    def test_covered_day_is_yesterday_local(self) -> None:
        org = self._org('umbrella', 'America/New_York')
        # 02:00 on the 15th in NY → the day that just ended is the 14th.
        self.assertEqual(
            self.scheduler.covered_day(org=org, now=self.now),
            date(2026, 1, 14),
        )

    def test_should_call_saturday_the_weekend_on_the_orgs_own_clock(self) -> None:
        org = self._org('wayne', 'Asia/Tokyo')
        # 20:00 UTC on Friday 16th is 05:00 on Saturday 17th in Tokyo.
        friday_utc = datetime(2026, 1, 16, 20, 0, tzinfo=UTC)
        self.assertTrue(self.scheduler.is_weekend(org=org, now=friday_utc))

    def test_should_not_call_a_weekday_the_weekend(self) -> None:
        org = self._org('stark', 'Europe/London')
        self.assertFalse(self.scheduler.is_weekend(org=org, now=self.now))
