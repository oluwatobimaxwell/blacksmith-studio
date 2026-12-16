"""`SeatUsage`: who takes a seat on a workspace's plan, and how many it has.

What takes a seat depends on the kind of workspace, and `SeatCounters`
holds how each kind counts. A team pays only
with credits and has no seats. A personal workspace, and a plan without
`included_seats`, has no cap.
"""

from __future__ import annotations

from datetime import datetime

from dateutil.relativedelta import relativedelta
from django.utils import timezone

from apps.billing.defaults import ONE_OFF_SEAT_KINDS, SEAT_METRICS
from apps.billing.models import ExtraTrialPurchase, Subscription
from apps.billing.plans import PlanCatalog
from apps.billing.seat_counters import SeatCounters

__all__ = ['SeatUsage']


class SeatUsage:
    def __init__(self, subscription=None) -> None:
        """`subscription`, when the caller already holds it, is not read
        again. Each workspace's is read once per `SeatUsage`."""
        self._subscriptions = {subscription.organization_id: subscription} if subscription is not None else {}

    def taken(self, organization) -> int:
        counter = SeatCounters.for_kind(organization.kind)
        return counter.taken(organization, month_start=self.month_start(organization))

    def included(self, organization) -> int | None:
        """The seats the workspace has: its plan's and those it bought.
        None is no cap; none at all once the subscription has lapsed."""
        plan = self.plan_for(organization)
        if plan is None or plan.included_seats is None:
            return None
        if not self._subscription(organization).gives_plan_benefits:
            return 0
        return plan.included_seats + self.extra_seats(organization)

    def left(self, organization) -> int | None:
        """Seats, or a hiring workspace's trials this month, still free;
        None when there is no cap."""
        included = self.included(organization)
        return None if included is None else max(0, included - self.taken(organization))

    def extra_seats(self, organization) -> int:
        """Seats bought beyond the plan's: on the subscription, or, for
        a trial, bought for this billing month."""
        if organization.kind in ONE_OFF_SEAT_KINDS:
            return sum(self._trials_bought(organization).values_list('quantity', flat=True))
        subscription = self._subscription(organization)
        return subscription.extra_seats if subscription else 0

    def extra_credits(self, organization) -> int:
        """Credits this month from the seats bought beyond the plan's: only
        those a payment has covered."""
        if organization.kind in ONE_OFF_SEAT_KINDS:
            return sum(self._trials_bought(organization).values_list('credits_added', flat=True))
        plan = self.plan_for(organization)
        if plan is None or not plan.has_seats:
            return 0
        subscription = self._subscription(organization)
        return subscription.paid_extra_seats * plan.extra_seat_credits if subscription else 0

    def plan_for(self, organization):
        """The workspace's plan, when its kind has seats."""
        if organization.kind not in SEAT_METRICS:
            return None
        subscription = self._subscription(organization)
        return PlanCatalog.all().get(subscription.plan_slug) if subscription else None

    def month_start(self, organization) -> datetime:
        """The start of the billing month the workspace is in, counted
        in months from its subscription's period (a yearly plan's period
        is a year, its trials still a month), or the calendar month
        without one."""
        subscription = self._subscription(organization)
        start = subscription.current_period_start if subscription else None
        now = timezone.now()
        if start is None or start > now:
            return now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        months = (now.year - start.year) * 12 + now.month - start.month
        month_start = start + relativedelta(months=months)
        return month_start if month_start <= now else start + relativedelta(months=months - 1)

    def _subscription(self, organization):
        """The workspace's subscription, or None without one."""
        if organization.pk not in self._subscriptions:
            self._subscriptions[organization.pk] = Subscription.objects.filter(organization=organization).first()
        return self._subscriptions[organization.pk]

    def _trials_bought(self, organization):
        return ExtraTrialPurchase.objects.filter(organization=organization, month_start=self.month_start(organization))
