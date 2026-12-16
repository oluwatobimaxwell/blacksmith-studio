from __future__ import annotations

from dataclasses import dataclass

__all__ = ['PriceRequest']


@dataclass(frozen=True)
class PriceRequest:
    """One plan price to exist at a vendor."""

    plan_slug: str
    plan_name: str
    #: ISO-4217, upper case.
    currency: str
    #: `PriceInterval` value: 'month' or 'year'.
    interval: str
    #: Minor units: cents, kobo.
    amount_minor: int
    #: `PriceKind` value: the plan's own price, or an extra seat's.
    kind: str = 'plan'
    #: Extra seats included in `amount_minor`, for a vendor that cannot
    #: put seats on a second line.
    extra_seats: int = 0
