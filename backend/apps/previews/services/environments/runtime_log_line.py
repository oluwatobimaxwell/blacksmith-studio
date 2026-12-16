from __future__ import annotations

from dataclasses import dataclass

__all__ = ['RuntimeLogLine']


@dataclass(frozen=True)
class RuntimeLogLine:
    """One line the app printed, and when, as Docker stamped it."""

    at: str
    text: str

    @classmethod
    def parse(cls, raw: str) -> 'RuntimeLogLine':
        stamp, _, text = raw.partition(' ')
        if 'T' not in stamp or not stamp[:4].isdigit():
            return cls(at='', text=raw)
        return cls(at=stamp, text=text)
