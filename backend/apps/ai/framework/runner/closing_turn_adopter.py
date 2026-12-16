from __future__ import annotations

from abc import ABC, abstractmethod

__all__ = ['ClosingTurnAdopter']


class ClosingTurnAdopter(ABC):
    """Something a tool writes against the turn that called it, which
    belongs on the turn the reader is left looking at. That turn is
    usually thinking and tool calls; the reply comes later."""

    #: The tool whose calls mean there is something to adopt.
    tool_name: str

    @abstractmethod
    def adopt(self, run, message) -> None:
        """Move what this run wrote onto `message`, its closing turn."""
