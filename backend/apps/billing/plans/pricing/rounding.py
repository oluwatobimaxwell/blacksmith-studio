"""`Rounding` — cents the way a price list rounds them."""

from __future__ import annotations

from decimal import ROUND_HALF_UP, Decimal

__all__ = ['Rounding']


class Rounding:
    @staticmethod
    def discounted_cents(cents: int, discount_percent: int) -> int:
        """`cents` less `discount_percent`, half a cent rounding up."""
        exact = Decimal(cents) * (100 - discount_percent) / 100
        return int(exact.quantize(Decimal(1), rounding=ROUND_HALF_UP))
