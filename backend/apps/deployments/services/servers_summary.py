"""`ServersSummary` — an environment's infrastructure by name, and how many of its joined servers are online."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['ServersSummary']


@dataclass(frozen=True)
class ServersSummary:
    infrastructure: str
    #: Servers that have joined; one still waiting to join is not counted.
    total: int
    online: int
