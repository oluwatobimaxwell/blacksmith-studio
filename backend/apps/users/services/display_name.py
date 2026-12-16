"""`DisplayName` — the name a sign-in provider gave us, read as a person's."""

from __future__ import annotations

__all__ = ['DisplayName']


class DisplayName:
    """Providers hand over whatever somebody typed, which can be a brand: "The Blacksmith" is greeted as nobody
    rather than as "The"."""

    NOT_NAMES = frozenset({'a', 'an', 'mr', 'mrs', 'ms', 'my', 'the'})

    def __init__(self, name: str) -> None:
        self.first, _, self.last = name.strip().partition(' ')

    @property
    def is_a_persons(self) -> bool:
        return self.first.lower() not in self.NOT_NAMES
