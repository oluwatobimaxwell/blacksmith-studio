"""`ShortCode` — a code a person reads off one screen and types or follows on another."""

from __future__ import annotations

import secrets

__all__ = ['ShortCode']


class ShortCode:
    """Groups of letters and digits from an alphabet chosen to be hard to mix up, read with dashes between them and
    taken back however they were typed."""

    def __init__(self, alphabet: str, *, groups: int, group_length: int) -> None:
        self.alphabet = alphabet
        self.groups = groups
        self.group_length = group_length

    @property
    def length(self) -> int:
        """Its characters, dashes left out."""
        return self.groups * self.group_length

    def new(self) -> str:
        """A new code, as people read it: "BCDF-GHJK"."""
        return self.grouped(''.join(secrets.choice(self.alphabet) for _ in range(self.length)))

    def grouped(self, normal: str) -> str:
        size = self.group_length
        return '-'.join(normal[at : at + size] for at in range(0, len(normal), size))

    @staticmethod
    def normal(typed: str) -> str:
        """The code in capitals without spaces or dashes, however it was typed."""
        return ''.join(typed.split()).replace('-', '').upper()
