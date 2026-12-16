"""`MonthlyBundle` — the credits a subscription includes this month: its
plan's, plus what each extra seat brings and this month's extra trials."""

from __future__ import annotations

from apps.billing.services.seats.seat_usage import SeatUsage
from apps.billing.services.subjects.billing_subject import BillingSubject


class MonthlyBundle:
    @staticmethod
    def credits(subject: BillingSubject, plan) -> int:
        """Nothing once the subscription has lapsed."""
        if subject.has_subscription and not subject.subscription.gives_plan_benefits:
            return 0
        return plan.monthly_credits + SeatUsage().extra_credits(subject.organization)
