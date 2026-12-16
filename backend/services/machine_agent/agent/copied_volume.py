"""`CopiedVolume` — one of a deploy's named volumes, and staging's of the same name it starts as a copy of."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['CopiedVolume']


@dataclass(frozen=True)
class CopiedVolume:
    #: As the Compose file names it: `data`.
    key: str
    #: Staging's: `shop-3f9a_data`.
    source: str
    #: The deploy's own: `shop-3f9a-feat-pay-a1b2_data`.
    target: str
    #: The services that mount it.
    services: tuple[str, ...]
