from __future__ import annotations

from dataclasses import dataclass, field

__all__ = ['ImportResult']


@dataclass(frozen=True)
class ImportResult:
    created: int = 0
    updated: int = 0
    #: `KEY: why`, for lines that were left out.
    skipped: list[str] = field(default_factory=list)
