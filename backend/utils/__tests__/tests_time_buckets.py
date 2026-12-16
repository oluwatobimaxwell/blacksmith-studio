from __future__ import annotations

from datetime import date

from django.test import SimpleTestCase
from django.utils import timezone

from utils import time_buckets


class GranularityTests(SimpleTestCase):
    def test_should_pick_days_up_to_forty_five_and_weeks_after(self) -> None:
        start = date(2026, 1, 1)
        self.assertEqual(time_buckets.granularity_for(start, date(2026, 2, 15)), 'day')
        self.assertEqual(time_buckets.granularity_for(start, date(2026, 2, 16)), 'week')

    def test_should_pick_weeks_up_to_two_hundred_ten_and_months_after(self) -> None:
        start = date(2026, 1, 1)
        self.assertEqual(time_buckets.granularity_for(start, date(2026, 7, 30)), 'week')
        self.assertEqual(time_buckets.granularity_for(start, date(2026, 7, 31)), 'month')


class BucketWalkTests(SimpleTestCase):
    def test_should_start_weekly_buckets_on_monday(self) -> None:
        buckets = list(time_buckets.iter_buckets(date(2026, 7, 1), date(2026, 7, 20), 'week'))
        self.assertEqual(buckets, [date(2026, 6, 29), date(2026, 7, 6), date(2026, 7, 13), date(2026, 7, 20)])
        self.assertTrue(all(b.weekday() == 0 for b in buckets))

    def test_should_roll_monthly_buckets_over_month_ends(self) -> None:
        buckets = list(time_buckets.iter_buckets(date(2026, 1, 31), date(2026, 3, 1), 'month'))
        self.assertEqual(buckets, [date(2026, 1, 1), date(2026, 2, 1), date(2026, 3, 1)])

    def test_should_walk_every_day_of_a_daily_window(self) -> None:
        buckets = list(time_buckets.iter_buckets(date(2026, 8, 30), date(2026, 9, 2), 'day'))
        self.assertEqual(len(buckets), 4)
        self.assertEqual(buckets[-1], date(2026, 9, 2))


class WindowBoundsTests(SimpleTestCase):
    def test_should_return_aware_bounds_with_an_exclusive_end(self) -> None:
        start, end = time_buckets.window_bounds(date(2026, 8, 1), date(2026, 8, 3))
        self.assertTrue(timezone.is_aware(start) and timezone.is_aware(end))
        self.assertEqual(timezone.localtime(start).date(), date(2026, 8, 1))
        self.assertEqual(timezone.localtime(end).date(), date(2026, 8, 4))
        self.assertEqual(timezone.localtime(end).hour, 0)


class GapFillTests(SimpleTestCase):
    def test_should_fill_quiet_buckets_with_the_default(self) -> None:
        rows = {date(2026, 8, 2): 5}
        filled = time_buckets.gap_fill(rows, date(2026, 8, 1), date(2026, 8, 3), 'day', default=lambda: 0)
        self.assertEqual(filled, [(date(2026, 8, 1), 0), (date(2026, 8, 2), 5), (date(2026, 8, 3), 0)])
