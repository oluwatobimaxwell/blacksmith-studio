"""Calendar buckets for windowed read models.

Every dashboard-style endpoint that rolls rows into a time series
needs the same three things: a bucket size that keeps the chart
legible across any span, a `Trunc*` expression to group by, and a
gap-filled walk over the window so quiet buckets still show as zero.
This module is that shared piece; the billing usage history and the
project dashboard both build on it.
"""

from __future__ import annotations

from collections.abc import Callable, Iterator, Mapping
from datetime import date, datetime, time, timedelta
from typing import TypeVar

from django.db import models
from django.db.models.functions import TruncDay, TruncMonth, TruncWeek
from django.utils import timezone

# Day-span thresholds where a series switches to a coarser bucket so
# the point count stays readable across any range.
WEEK_ABOVE_DAYS = 45
MONTH_ABOVE_DAYS = 210

T = TypeVar('T')


class Granularity(models.TextChoices):
    DAY = 'day', 'Day'
    WEEK = 'week', 'Week'
    MONTH = 'month', 'Month'


def granularity_for(date_from: date, date_to: date) -> str:
    span = (date_to - date_from).days
    if span <= WEEK_ABOVE_DAYS:
        return Granularity.DAY
    if span <= MONTH_ABOVE_DAYS:
        return Granularity.WEEK
    return Granularity.MONTH


def trunc_for(granularity: str) -> type[TruncDay] | type[TruncWeek] | type[TruncMonth]:
    return {
        Granularity.DAY: TruncDay,
        Granularity.WEEK: TruncWeek,
        Granularity.MONTH: TruncMonth,
    }[granularity]


def window_bounds(date_from: date, date_to: date) -> tuple[datetime, datetime]:
    """Aware `[start, end)` datetimes covering the inclusive date span,
    in the current timezone — so a range filter can hit an index
    instead of casting every row to a date."""
    start = timezone.make_aware(datetime.combine(date_from, time.min))
    end = timezone.make_aware(datetime.combine(date_to + timedelta(days=1), time.min))
    return start, end


def as_bucket_date(value) -> date:
    # Trunc* returns a (tz-aware) datetime; the local date is the key.
    return value.date() if hasattr(value, 'date') else value


def bucket_start(day: date, granularity: str) -> date:
    if granularity == Granularity.WEEK:
        return day - timedelta(days=day.weekday())  # Monday, matches TruncWeek
    if granularity == Granularity.MONTH:
        return day.replace(day=1)
    return day


def next_bucket(day: date, granularity: str) -> date:
    if granularity == Granularity.WEEK:
        return day + timedelta(weeks=1)
    if granularity == Granularity.MONTH:
        return (day.replace(day=1) + timedelta(days=32)).replace(day=1)
    return day + timedelta(days=1)


def iter_buckets(date_from: date, date_to: date, granularity: str) -> Iterator[date]:
    cursor = bucket_start(date_from, granularity)
    while cursor <= date_to:
        yield cursor
        cursor = next_bucket(cursor, granularity)


def gap_fill(
    rows_by_bucket: Mapping[date, T],
    date_from: date,
    date_to: date,
    granularity: str,
    default: Callable[[], T],
) -> list[tuple[date, T]]:
    """One entry per bucket in the window, `default()` where no row
    landed, so a series never has holes for quiet stretches."""
    return [
        (bucket, rows_by_bucket.get(bucket, default()))
        for bucket in iter_buckets(date_from, date_to, granularity)
    ]
