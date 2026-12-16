"""`ImplementationThread` — a teammate writing, out loud.

The same in-place message every other slow job on this product uses.
A run takes minutes and touches a repository; without something in
the thread for that whole time, whoever pressed the button sees a
promise and then nothing.

Its own subclass only to say what it says while it works and when it
cannot. Everything else — the throttle, the fan-out, the guarantee
that it never ends reading "working" — is `InPlaceMessage`'s.
"""

from __future__ import annotations

from typing import Any, ClassVar

from apps.ai.services.in_place_message import InPlaceMessage

__all__ = ['ImplementationThread']


class ImplementationThread(InPlaceMessage):
    opening: ClassVar[str] = 'Picking this up…'
    unavailable: ClassVar[str] = (
        "I couldn't get this written — the repository may not be "
        'reachable right now. Nothing has been pushed.'
    )

    @classmethod
    def describe(cls, event: dict[str, Any]) -> str:
        """The agent's own steps, plus the phases around them.

        `ProgressLine` reads tool calls and ignores everything else,
        which is right for a run that only reads. This one is
        bracketed by work of ours — cutting the branch, committing,
        pushing — and those lines are the ones somebody waiting
        actually wants, so they are shown as they arrive.
        """
        if event.get('kind') == 'log':
            return (event.get('line') or '').strip()
        return super().describe(event)
