"""`FoundFinding` — one problem as a scan reports it, before it is matched against what was found before."""

from __future__ import annotations

import hashlib
from dataclasses import dataclass, field
from typing import Any

__all__ = ['FoundFinding']


@dataclass(frozen=True)
class FoundFinding:
    kind: str
    tool: str
    rule: str
    severity: str
    title: str
    description: str
    location: dict[str, Any] = field(default_factory=dict)
    #: What makes it the same problem in the same place from one scan to the next, before hashing.
    identity: str = ''

    @property
    def fingerprint(self) -> str:
        return hashlib.sha256(f'{self.tool}|{self.rule}|{self.identity}'.encode()).hexdigest()
