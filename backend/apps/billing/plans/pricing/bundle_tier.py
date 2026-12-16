"""`BundleTier` — one plan in a kind's bundle pricing."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['BundleTier']


@dataclass(frozen=True)
class BundleTier:
    slug: str
    name: str
    #: Position in the catalogue; within a kind, the upgrade path.
    order: int
    price_cents: int
    monthly_credits: int
    #: 0 to 100, taken off the top-up rate.
    topup_discount_percent: int = 0
    #: Slug of a size in `PREVIEW_SIZES`.
    preview_size: str = 'small'
    max_live_previews: int = 1
