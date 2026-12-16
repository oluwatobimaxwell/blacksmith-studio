from __future__ import annotations

from django.db import transaction

from apps.billing.exceptions import QuotaCheckResult
from apps.billing.services.credits.monthly_bundle import MonthlyBundle
from apps.billing.services.credits.sources.credit_source import CreditSource
from apps.billing.services.credits.sources.wallet_credits import WalletCredits
from apps.billing.services.subjects.billing_subject import BillingSubject

__all__ = ['PlanCredits']


class PlanCredits(CreditSource):
    """The plan's credits for the month, then the ones the workspace bought. A month's credits don't carry over."""

    def __init__(self, subject: BillingSubject) -> None:
        super().__init__(subject)
        self._wallet = WalletCredits(subject)

    def check(self, amount: int) -> QuotaCheckResult:
        used, included = self._used_this_month, self._included
        allowed = used + amount <= included or self._wallet.can_afford(amount)
        return self._result(current=used, limit=included, allowed=allowed)

    @transaction.atomic
    def spend(self, amount: int) -> int:
        from_plan = min(amount, max(0, self._included - self._used_this_month))
        if from_plan > 0:
            self._count(from_plan)
        left = amount - from_plan
        return self._wallet.spend(left) if left > 0 else 0

    @property
    def _included(self) -> int:
        return MonthlyBundle.credits(self._subject, self._plan)
