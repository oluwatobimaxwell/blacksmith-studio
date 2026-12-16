"""`WrapUp` — the answer owed by a run that ran out of steps."""
from __future__ import annotations

from dataclasses import replace
from typing import Any

from services.claude_code.server.config import config
from services.claude_code.server.outcome import MAX_TURNS, Outcome

__all__ = ['WrapUp']


class WrapUp:
    """A run that stops at its budget while it owes a structured answer has read its way to most of one and said none
    of it. It is asked once more, in the same session, with nothing left to read or run: the answer from what it has.
    """

    PROMPT = (
        'You have used every step you had. Do not read, search or run anything more. Give your answer now, in the '
        'required form, from what you have already read. Where you could not check something, say so in the answer.'
    )

    @staticmethod
    def is_owed(outcome: Outcome, options: Any) -> bool:
        return (
            outcome.stopped == MAX_TURNS and outcome.structured is None
            and bool(outcome.session_id) and getattr(options, 'output_format', None) is not None
        )

    @staticmethod
    def options(options: Any, session_id: str) -> Any:
        """The run's own options, carried on in its session, with no tools and room for the answer alone."""
        return replace(
            options, resume=session_id, session_id=None, allowed_tools=[], max_turns=config.WRAP_UP_TURNS,
        )
