from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.billing.models import ProviderPrice

__all__ = ['ChangeQuote']


@dataclass(frozen=True)
class ChangeQuote:
    """A plan change, priced: the subscription as Paystack has it, the
    price it moves to, today's charge and when the period ends."""

    vendor: dict
    price: 'ProviderPrice'
    today_usd_cents: int
    period_end: datetime | None
