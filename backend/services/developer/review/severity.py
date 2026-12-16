"""Finding severity, and how it is parsed.

The ordering matters and is relied on twice: callers filter on
`>= min_severity`, and a review only asks for changes when something
critical landed. Do not reorder.
"""

from __future__ import annotations

from enum import IntEnum

__all__ = ['Severity']


class Severity(IntEnum):
    LOW = 0
    MEDIUM = 1
    HIGH = 2
    CRITICAL = 3

    @classmethod
    def parse(cls, raw: str) -> 'Severity':
        try:
            return cls[(raw or '').strip().upper()]
        except KeyError as exc:
            raise ValueError(f'unknown severity: {raw!r}') from exc

    @property
    def label(self) -> str:
        return self.name.lower()
