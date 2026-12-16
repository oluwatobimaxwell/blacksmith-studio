"""`CreditWallet` — purchased AI-credit balance for a billing subject.

Separate from the plan-included daily/monthly allowances (those are
counters on `UsageCounter`). Purchased credits never expire and never
reset; refunds decrement back to a floor of 0 (a negative balance
flags for manual review rather than auto-correcting).

Atomic decrement: wallet writes always go through `F('purchased_balance')`
arithmetic in a transaction, so concurrent AI calls that race on the
last credit don't both succeed.
"""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

# Default low-balance alert threshold (credits) seeded on new wallets.
# 0 = alert disabled; owners raise it from the billing UI.
DEFAULT_LOW_BALANCE_THRESHOLD = 0


class CreditWalletManager(models.Manager):
    def get_for_subject(self, subject, *, lock: bool = False) -> 'CreditWallet':
        qs = self.select_for_update() if lock else self.get_queryset()
        return qs.get(organization=subject.organization)


class CreditWallet(BaseModel):
    organization = models.OneToOneField(
        'organizations.Organization',
        on_delete=models.CASCADE,
        related_name='credit_wallet',
    )

    purchased_balance = models.PositiveIntegerField(default=0)

    # When purchased_balance drops below this, the low-balance sweep
    # notifies the org's owner + billing managers. 0 = disabled.
    low_balance_threshold = models.PositiveIntegerField(
        default=DEFAULT_LOW_BALANCE_THRESHOLD,
    )
    # One-shot guard so the alert fires once per crossing, not on every
    # AI call. Cleared back to null when the wallet is topped up (see
    # `CreditPurchaseService`), which re-arms the alert.
    low_balance_alerted_at = models.DateTimeField(null=True, blank=True)

    objects = CreditWalletManager()

    def __str__(self) -> str:
        return (
            f'CreditWallet({self.organization.slug}, '
            f'balance={self.purchased_balance})'
        )
