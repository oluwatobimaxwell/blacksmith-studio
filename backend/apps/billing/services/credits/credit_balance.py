"""`CreditBalance` — what a workspace can still spend, and where it comes
from: the plan's credits left this month, and the credits it bought.

The one place "how many credits are left" is answered, so a banner, an
alert and the credits page can't disagree: a workspace with plan credits
left is not out of credits because it has never topped up."""

from __future__ import annotations

from dataclasses import dataclass

from apps.billing.enums import PeriodKind, UsageMetric
from apps.billing.mode import is_plan_mode_for
from apps.billing.plans import get_plan
from apps.billing.services.credits.monthly_bundle import MonthlyBundle
from apps.billing.services.subjects.billing_subject import BillingSubject
from apps.billing.services.usage.usage_repo import UsageRepo


@dataclass(frozen=True)
class CreditBalance:
    included_month: int
    included_remaining_month: int
    purchased_balance: int

    @property
    def available(self) -> int:
        return self.included_remaining_month + self.purchased_balance

    @classmethod
    def of(cls, subject: BillingSubject) -> 'CreditBalance':
        purchased = subject.wallet.purchased_balance
        if not is_plan_mode_for(subject.organization):
            # No monthly bundle: the wallet is all there is.
            return cls(included_month=0, included_remaining_month=0, purchased_balance=purchased)
        included = MonthlyBundle.credits(subject, get_plan(subject.subscription.plan_slug))
        used = UsageRepo().current(subject, UsageMetric.AI_CREDITS, period_kind=PeriodKind.MONTH)
        return cls(
            included_month=included,
            included_remaining_month=max(included - used, 0),
            purchased_balance=purchased,
        )
