"""`WorkspaceStanding`: whether a workspace's plan gives it anything right now.

It gates only what a plan defines, its credits and its seats: never projects, sprints or tickets.
"""

from __future__ import annotations

from datetime import timedelta
from functools import cached_property

from django.utils import timezone

from apps.billing.enums import SubscriptionStatus
from apps.billing.exceptions import WorkspaceExpired, WriteBlockedPastDue
from apps.billing.mode import plan_limits_enforced_for
from apps.billing.services.subjects.billing_subject import BillingSubject

__all__ = ['WorkspaceStanding']

#: How long a payment may be past due before the plan stops giving, so there is time to pay it.
PAST_DUE_GRACE = timedelta(days=3)


class WorkspaceStanding:
    def __init__(self, subject: BillingSubject) -> None:
        self.subject = subject

    @cached_property
    def refusal(self) -> Exception | None:
        """Why the plan gives nothing: no plan, an expired trial, or a payment past due beyond its grace. None for a
        workspace on credits, whose balance is its only gate."""
        if not plan_limits_enforced_for(self.subject.organization):
            return None
        sub = self.subject.subscription
        if sub.status == SubscriptionStatus.EXPIRED:
            # No trial end and no vendor subscription: it never trialed or paid.
            never_had_plan = sub.trial_end is None and not sub.provider_subscription_id
            return WorkspaceExpired(plan_slug=sub.plan_slug, never_had_plan=never_had_plan)
        days = self._days_past_due(sub)
        if days > PAST_DUE_GRACE.days:
            return WriteBlockedPastDue(plan_slug=sub.plan_slug, days_past_due=days)
        return None

    @property
    def refusal_code(self) -> str:
        """For a screen to explain before anyone tries: `plan_needed`, `trial_ended`, `past_due`, or blank."""
        return self.refusal.code if self.refusal is not None else ''

    def require(self) -> None:
        if self.refusal is not None:
            raise self.refusal

    @staticmethod
    def _days_past_due(sub) -> int:
        if sub.status != SubscriptionStatus.PAST_DUE:
            return 0
        return max((timezone.now() - (sub.current_period_end or sub.updated_at)).days, 0)
