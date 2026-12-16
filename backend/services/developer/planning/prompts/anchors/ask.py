"""Somebody asked for one thing — write the ticket for it.

The three other anchors say what a *sprint* is for. This one says what
a single ticket is for: the request as the person made it, the
conversation it came out of, and the brief of the sprint it lands in.
The brief is given, never written — the sprint already has one, and
this ticket ladders up to it like every other.

Grounded for the same reason the planner is. A ticket written from a
chat alone can ask for something the repository already has; one
written from the checkout, beside the tickets already on the sprint,
cannot — and that is the whole of the reason to spend a run on one.
"""

from __future__ import annotations

from services.developer.planning.prompts.anchors.anchor import Anchor

__all__ = ['AskAnchor']


class AskAnchor(Anchor):
    def __init__(self, ask: str, *, brief: str = '', context: str = '') -> None:
        #: What they asked for, in their words.
        self._ask = ask.strip()
        #: The sprint's brief, if it has one.
        self._brief = brief.strip()
        #: What was said around the ask — rendered by the app from the
        #: conversation, so the ticket can be written for why it was
        #: asked and not only what.
        self._context = context.strip()

    @property
    def writes_brief(self) -> bool:
        return False

    def render(self) -> str:
        lines = [
            'WHAT THIS TICKET IS FOR',
            '',
            'Somebody on the team asked for one thing, and you are '
            'writing the ticket for it. Their ask:',
            '',
            self._ask,
        ]
        if self._context:
            lines.extend(['', 'Said around it:', '', self._context])
        if self._brief:
            lines.extend([
                '',
                'The sprint it lands in has an agreed brief. The ticket '
                'must ladder up to it and may not contradict it:',
                '',
                self._brief,
            ])
        # What is already on the sprint, and what to do about it, is
        # the existing-tickets block's to say — the same way for a
        # sprint and for one ticket.
        lines.extend([
            '',
            'One ticket. If it is really two, write the first and name '
            'the second in Open questions.',
        ])
        return '\n'.join(lines)
