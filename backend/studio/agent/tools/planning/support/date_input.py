"""`DateInput` — an ISO date from a tool call."""

from __future__ import annotations

from datetime import date

__all__ = ['DateInput']


class DateInput:
    """Parses the model's date strings; anything unreadable is `None`."""

    @staticmethod
    def parse(raw: str | None) -> date | None:
        if not raw:
            return None
        try:
            return date.fromisoformat(raw)
        except (TypeError, ValueError):
            return None
