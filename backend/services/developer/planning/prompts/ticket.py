"""How one ticket reads.

The quality bar, the no-tech rule, the anti-patterns, the template and
the worked example are not ours. They are shared with the two other
paths that write tickets — enrichment and the `add_task` tool — and
were consolidated precisely because three copies of "what a good PM
brief looks like" drift. So they arrive as text, composed by the app
from `compose_brief_guidance()`, and this block wraps them.

The template in particular is not ours to vary. `parse-task-brief.ts`
reads `## Context`, `## Outcome`, `## Acceptance criteria` and the two
optional tail sections by name, and draws each one differently — the
criteria as the deliverable, the tail folded away until asked for. A
ticket that renames a heading loses its shape on the page and falls
back to seven hundred words at one weight.

What this block adds is the part only a *plan* can do. Enrichment
wrote one ticket per call, having seen one title and none of its
neighbours; writing all of them at once is what makes the difference
below possible, and saying so is what makes it happen.
"""

from __future__ import annotations

__all__ = ['TicketBlock']


class TicketBlock:
    def __init__(self, shared_rules: str) -> None:
        self._shared = shared_rules.strip()

    def render(self) -> str:
        blocks = ['HOW A TICKET READS']
        if self._shared:
            blocks.append(self._shared)
        blocks.extend([self._finished(), self._for_its_reader(), self._as_one()])
        return '\n\n'.join(blocks)

    @staticmethod
    def _finished() -> str:
        return (
            '## Finished, not outlined\n'
            '\n'
            'Every `description` is complete on arrival. An engineer '
            'opens it tomorrow and starts, with nothing else to read '
            'and nobody to ask. Nothing fills it in afterwards — there '
            'is no second pass.'
        )

    @staticmethod
    def _for_its_reader() -> str:
        return (
            '## Written for the person you gave it to\n'
            '\n'
            'You are assigning these tickets, so you know who reads '
            'each one. Write it for them: the level beside their name '
            'says how much to spell out, and what they are working '
            'towards says which details are worth their time.\n'
            '\n'
            'The structure never changes — same sections, same order, '
            'whoever picks it up. What changes is how much is left '
            'implicit. Under-explaining to somebody early in their '
            'career reads as confusing, which is the failure people '
            'actually report; over-explaining to somebody senior reads '
            'as condescending.'
        )

    @staticmethod
    def _as_one() -> str:
        return (
            '## One sprint, not a pile of tickets\n'
            '\n'
            'You are writing all of them at once, which is the thing a '
            'ticket-at-a-time writer cannot do. Use it:\n'
            '\n'
            '- Where one ticket depends on another, say so in its '
            '`## Context` and name the other by its title. A reader '
            'who cannot tell what has to land first will start in the '
            'wrong place.\n'
            '- No two tickets may claim the same acceptance criterion. '
            'If two overlap, one of them is doing the other\'s work '
            'and the sprint is smaller than it looks.\n'
            '- Read the set before you submit it, not just each '
            'ticket. Does the order hold? Does every ticket have '
            'somebody to do it? Does finishing all of them actually '
            'deliver what the brief asked for? If not, the plan is '
            'wrong however good each ticket reads on its own.'
        )
