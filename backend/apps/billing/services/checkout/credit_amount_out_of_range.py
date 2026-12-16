from __future__ import annotations

__all__ = ['CreditAmountOutOfRange']


class CreditAmountOutOfRange(ValueError):
    """A freeform credit purchase below the floor of the provider taking
    it. There is no ceiling of ours: a mistyped amount can be refunded, and
    the provider refuses an absurd one itself."""
