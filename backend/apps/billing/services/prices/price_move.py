from __future__ import annotations

from dataclasses import dataclass

from apps.billing.models import ProviderPrice, Subscription

__all__ = ['PriceMove']


@dataclass(frozen=True)
class PriceMove:
    subscription: Subscription
    old: ProviderPrice
    new: ProviderPrice
