from __future__ import annotations

from dataclasses import dataclass

__all__ = ['WalletDebit']


@dataclass(frozen=True)
class WalletDebit:
    """What came out of a wallet, which may be less than was asked."""

    taken: int
    balance_after: int
