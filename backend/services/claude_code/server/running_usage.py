"""`RunningUsage` — what a run has consumed so far, per model."""

from __future__ import annotations

from typing import Any

from services.claude_code.server.config import config
from services.claude_code.server.events import AgentEvent

__all__ = ['RunningUsage']


class RunningUsage:
    """Tokens spent so far, so a run cut short can still be billed.

    The final result carries the run's bill, but a run that is stopped
    or whose container is removed never reaches it. Each assistant
    message carries its own model call's usage; kept here and sent on
    as a running total, the worker always holds the latest figure and
    bills that when no result comes.

    Keyed by message id: the CLI can send one API call as several
    messages, one per content block, each carrying the same usage, and
    summing those would bill the call several times.
    """

    def __init__(self) -> None:
        self._calls: dict[str, tuple[str, dict[str, int]]] = {}

    def add(self, message: Any) -> bool:
        """Take in a message; True when the total moved."""
        if type(message).__name__ != 'AssistantMessage':
            return False
        usage = getattr(message, 'usage', None)
        if not isinstance(usage, dict) or not usage:
            return False
        counts = AgentEvent._counts(usage)
        if not any(counts.values()):
            return False
        key = str(getattr(message, 'message_id', None) or len(self._calls))
        model = getattr(message, 'model', None) or config.MODEL
        entry = (model, counts)
        if self._calls.get(key) == entry:
            return False
        self._calls[key] = entry
        return True

    def entries(self) -> list[dict[str, Any]]:
        """The total per model, in the shape a result's usage takes."""
        totals: dict[str, dict[str, int]] = {}
        for model, counts in self._calls.values():
            into = totals.setdefault(model, dict.fromkeys(counts, 0))
            for name, value in counts.items():
                into[name] += value
        return [{'model': model, **counts} for model, counts in totals.items()]
