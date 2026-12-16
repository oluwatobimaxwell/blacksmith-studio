"""`CreditWalletTransaction` — one immutable row per `CreditWallet`
mutation: the statement line for every purchase, grant/revoke, and AI
charge.

Each row captures `balance_before` and `balance_after` so the exact
opening balance of any deduction is recoverable without replaying the
whole history — "the credit balance before the current record was
deducted." `delta` is signed (negative = debit); `kind` records the
source so a statement can group without inspecting the amount.

Rows are written inside the same locked transaction that mutates the
wallet (see `CreditWalletTransactionManager.record`), so the ledger can
never drift from the real balance.
"""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.billing.enums import CreditTransactionKind


class CreditWalletTransactionManager(models.Manager):
    def record(
        self,
        *,
        organization,
        kind: str,
        delta: int,
        balance_before: int,
        balance_after: int,
        reason: str = '',
    ) -> 'CreditWalletTransaction':
        """Append a statement line. Call inside the atomic block that
        already holds the wallet row locked, passing the balances read
        before and written after the mutation."""
        return self.create(
            organization=organization,
            kind=kind,
            delta=delta,
            balance_before=balance_before,
            balance_after=balance_after,
            reason=reason,
        )


class CreditWalletTransaction(BaseModel):
    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.CASCADE,
        related_name='credit_wallet_transactions',
    )

    kind = models.CharField(max_length=16, choices=CreditTransactionKind.choices)

    # Signed: negative debits (AI charges, revokes), positive credits
    # (purchases, grants).
    delta = models.IntegerField()

    # Wallet balance immediately before and after this mutation. Both
    # are non-negative (the wallet floors at 0), so `balance_before` is
    # the opening balance of the deduction.
    balance_before = models.PositiveIntegerField()
    balance_after = models.PositiveIntegerField()

    # Free-text context — the adjustment reason, or a short note on the
    # AI charge (model / call). Optional.
    reason = models.TextField(blank=True, default='')

    objects = CreditWalletTransactionManager()

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['organization', '-created_at']),
            models.Index(fields=['organization', 'kind', '-created_at']),
        ]

    def __str__(self) -> str:
        sign = '+' if self.delta >= 0 else ''
        return (
            f'CreditWalletTransaction({self.organization_id}, {self.kind}, '
            f'{sign}{self.delta}, {self.balance_before}→{self.balance_after})'
        )
