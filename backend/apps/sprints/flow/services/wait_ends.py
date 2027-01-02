"""`WaitEnds` — a wait in a stage's queue ending without the ticket let in: why (`StageQueueDrop`), and what the person
who asked is told."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['WaitEnds']


@dataclass(frozen=True)
class WaitEnds:
    because: str
    said: str = ''
