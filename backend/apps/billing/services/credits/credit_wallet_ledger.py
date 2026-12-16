"""`CreditWalletLedger`: the sole writer of a workspace's bought credits.

Each change holds the wallet's row, so charges racing for the last credit wait their turn, and writes the statement
line beside it, so the statement always adds up to the balance.
"""

from __future__ import annotations

from django.db import transaction

from apps.billing.models import CreditWallet, CreditWalletTransaction
from apps.billing.services.credits.wallet_debit import WalletDebit

__all__ = ['CreditWalletLedger']


class CreditWalletLedger:
    def __init__(self, organization) -> None:
        self._organization = organization

    @transaction.atomic
    def add(self, credits: int, *, kind: str, reason: str) -> CreditWalletTransaction:
        """Put credits in. The low-balance alert may sound again."""
        wallet = self._locked_wallet()
        wallet.low_balance_alerted_at = None
        wallet.save(update_fields=['low_balance_alerted_at'])
        return self._move(wallet, credits, kind=kind, reason=reason)

    @transaction.atomic
    def take(self, credits: int, *, kind: str, reason: str = '') -> WalletDebit:
        """Take credits out, as many as there are. A take that finds none leaves a statement line only when it
        gives a reason."""
        wallet = self._locked_wallet()
        taken = max(0, min(credits, wallet.purchased_balance))
        if taken or reason:
            self._move(wallet, -taken, kind=kind, reason=reason)
        return WalletDebit(taken=taken, balance_after=wallet.purchased_balance)

    def _locked_wallet(self) -> CreditWallet:
        return CreditWallet.objects.select_for_update().get(organization=self._organization)

    def _move(self, wallet: CreditWallet, delta: int, *, kind: str, reason: str) -> CreditWalletTransaction:
        before = wallet.purchased_balance
        wallet.purchased_balance = before + delta
        wallet.save(update_fields=['purchased_balance', 'updated_at'])
        return CreditWalletTransaction.objects.record(
            organization=self._organization, kind=kind, delta=delta,
            balance_before=before, balance_after=wallet.purchased_balance, reason=reason,
        )
