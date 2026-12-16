from __future__ import annotations

from dataclasses import dataclass
from datetime import date

MAX_EVENTS_LIMIT = 200
DEFAULT_EVENTS_LIMIT = 50

__all__ = ['DEFAULT_EVENTS_LIMIT', 'MAX_EVENTS_LIMIT', 'UsageHistoryQuery']


@dataclass(frozen=True)
class UsageHistoryQuery:
    organization_id: str
    date_from: date
    date_to: date
    kind: str | None = None
    limit: int = DEFAULT_EVENTS_LIMIT
    offset: int = 0
