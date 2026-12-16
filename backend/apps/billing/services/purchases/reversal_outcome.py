from __future__ import annotations

from dataclasses import dataclass

from apps.billing.models import CreditPurchase

__all__ = ['ReversalOutcome']


@dataclass(frozen=True)
class ReversalOutcome:
    #: The row as it now stands. The caller's own instance is left
    #: alone — this one was re-read under the lock, and it is the one
    #: to serialize back.
    purchase: CreditPurchase
    #: What actually came out of the wallet.
    credits_removed: int
    #: What the wallet could not cover, because it was already spent.
    #: Zero on the ordinary path.
    credits_short: int
    balance_after: int
