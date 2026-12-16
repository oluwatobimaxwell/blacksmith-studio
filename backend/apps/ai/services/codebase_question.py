"""`CodebaseQuestionThread` — the message a slow answer grows into.

An `InPlaceMessage` whose run streams: each step the agent takes is
shown under the opening as one line of plain English, throttled, so
the wait shows what is happening rather than nothing.
"""

from __future__ import annotations

from typing import ClassVar

from apps.ai.services.in_place_message import InPlaceMessage

__all__ = ['CodebaseQuestionThread']


class CodebaseQuestionThread(InPlaceMessage):
    opening: ClassVar[str] = 'Reading the codebase…'
    unavailable: ClassVar[str] = (
        "I couldn't read the codebase to answer that — the repository may "
        'not be reachable right now. Ask me again in a little while.'
    )
