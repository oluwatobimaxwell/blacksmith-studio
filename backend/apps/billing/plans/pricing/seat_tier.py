"""`SeatTier` — one plan in a kind's seat pricing."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['SeatTier']


@dataclass(frozen=True)
class SeatTier:
    slug: str
    name: str
    #: Position in the catalogue; within a kind, the upgrade path.
    order: int
    #: Learners, developers, or trials a month the price includes. The
    #: plan runs as many live previews at once.
    seats: int
    #: What each seat costs on top of its credits.
    fee_cents: int
    #: Slug of a size in `PREVIEW_SIZES`.
    preview_size: str = 'medium'
