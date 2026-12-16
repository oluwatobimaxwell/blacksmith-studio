from __future__ import annotations

from apps.billing.enums import CreditTransactionKind
from apps.billing.exceptions import QuotaCheckResult
from apps.billing.services.credits.credit_wallet_ledger import CreditWalletLedger
from apps.billing.services.credits.sources.credit_source import CreditSource

__all__ = ['WalletCredits']


class WalletCredits(CreditSource):
    """The credits a workspace bought, and nothing else: one that pays only with credits, or whose plan lapsed."""

    def can_afford(self, amount: int) -> bool:
        return self._subject.wallet.purchased_balance >= amount

    def check(self, amount: int) -> QuotaCheckResult:
        balance = self._subject.wallet.purchased_balance
        return self._result(current=0, limit=balance, allowed=balance >= amount)

    def spend(self, amount: int) -> int:
        debit = CreditWalletLedger(self._subject.organization).take(amount, kind=CreditTransactionKind.AI_CHARGE)
        return amount - debit.taken
