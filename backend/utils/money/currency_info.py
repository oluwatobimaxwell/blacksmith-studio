from __future__ import annotations

from dataclasses import dataclass, field
from decimal import Decimal

from django.conf import settings

__all__ = ['CurrencyInfo']


@dataclass(frozen=True)
class CurrencyInfo:
    """One currency, entire: everything a surface needs to show an amount in
    it, and how it converts from the catalog's dollars."""

    #: ISO-4217, upper case.
    code: str
    symbol: str
    #: "US dollar".
    name: str
    #: The word a sentence uses: "charged in dollars".
    label: str
    #: Digits after the point: an amount is held in 10**decimals minor units.
    decimals: int = 2
    #: IANA zones whose readers are shown prices in it.
    time_zones: tuple[str, ...] = field(default_factory=tuple)
    #: The setting holding how many of it buy one US dollar; None for a
    #: currency shown but never converted to.
    rate_setting: str | None = None

    @property
    def per_usd(self) -> Decimal | None:
        """How many of it one US dollar buys; None when it has no rate."""
        if self.code == 'USD':
            return Decimal(1)
        if self.rate_setting is None:
            return None
        rate = getattr(settings, self.rate_setting, None)
        return Decimal(str(rate)) if rate else None

    @property
    def minor_per_major(self) -> int:
        return 10 ** self.decimals
