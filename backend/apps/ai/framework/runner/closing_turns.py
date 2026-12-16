from __future__ import annotations

from apps.ai.framework.runner.closing_turn_adopter import ClosingTurnAdopter

__all__ = ['ClosingTurns']


class ClosingTurns:
    """Everything a closing turn takes over from the turns before it, registered by the product whose tools wrote it."""

    _adopters: list[ClosingTurnAdopter] = []

    @classmethod
    def register(cls, *adopters: ClosingTurnAdopter) -> None:
        cls._adopters.extend(adopters)

    @classmethod
    def close(cls, run, message, *, called_tools) -> None:
        for adopter in cls._adopters:
            if adopter.tool_name in called_tools:
                adopter.adopt(run, message)
