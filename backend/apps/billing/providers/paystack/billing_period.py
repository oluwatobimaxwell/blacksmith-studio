from __future__ import annotations

from datetime import datetime

from dateutil.parser import isoparse
from dateutil.relativedelta import relativedelta

__all__ = ['BillingPeriod']


class BillingPeriod:
    """A billing interval as a length of time, in our words or Paystack's."""

    _YEARLY = frozenset({'year', 'annual', 'annually'})

    @classmethod
    def delta(cls, interval: str) -> relativedelta:
        return relativedelta(years=1) if interval in cls._YEARLY else relativedelta(months=1)

    @classmethod
    def start_of(cls, end: datetime, interval: str) -> datetime:
        """When the period ending at `end` began."""
        return end - cls.delta(interval)

    @classmethod
    def seconds(cls, end: datetime, interval: str) -> float:
        """How long the period ending at `end` is."""
        return (end - cls.start_of(end, interval)).total_seconds()

    @staticmethod
    def parse(value) -> datetime | None:
        """A date Paystack sent, which may be missing."""
        return isoparse(value) if value else None
