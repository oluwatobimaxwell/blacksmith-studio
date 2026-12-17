from __future__ import annotations

from utils.refusal import Refusal

__all__ = ['CreditAmountOutOfRange']


class CreditAmountOutOfRange(Refusal, ValueError):
    """A freeform credit purchase below the floor of the provider taking
    it. There is no ceiling of ours: a mistyped amount can be refunded, and
    the provider refuses an absurd one itself."""
