from __future__ import annotations

from apps.billing.exceptions import QuotaCheckResult
from apps.billing.services.credits.sources.credit_source import CreditSource

__all__ = ['UncappedCredits']


class UncappedCredits(CreditSource):
    """Counted by the month and never refused: an instance on its own AI keys, or one with billing off."""

    has_topup_option = False

    def check(self, amount: int) -> QuotaCheckResult:
        return self._result(current=0, limit=None, allowed=True)

    def spend(self, amount: int) -> int:
        self._count(amount)
        return 0
