from __future__ import annotations

from apps.billing.seat_counter import SeatCounter

__all__ = ['SeatCounters']


class SeatCounters:
    """How each kind of workspace counts its seats. A product adds its own kinds when it starts."""

    _by_kind: dict[str, SeatCounter] = {}

    @classmethod
    def register(cls, kind: str, counter: SeatCounter) -> None:
        cls._by_kind[kind] = counter

    @classmethod
    def for_kind(cls, kind: str) -> SeatCounter:
        return cls._by_kind.get(kind) or SeatCounter()
