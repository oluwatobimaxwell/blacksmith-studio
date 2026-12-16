from __future__ import annotations

from dataclasses import dataclass

__all__ = ['AiAccountAmount']


@dataclass(frozen=True)
class AiAccountAmount:
    """What is left in one currency, as the provider writes it, such as "12.40"."""

    currency: str
    total: str
    topped_up: str
    granted: str
