"""`ThreadLine` — one thing said in a thread, by whom, when and how."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime

__all__ = ['ThreadLine']


@dataclass(frozen=True)
class ThreadLine:
    #: `person`, who the thread is with, or `agent`, who they talk to.
    speaker: str
    text: str
    at: datetime
    #: `chat` or `voice`.
    medium: str
