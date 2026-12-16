from __future__ import annotations

__all__ = ['UnknownCurrency']


class UnknownCurrency(LookupError):
    """A currency code no entry in `Currencies` describes."""
