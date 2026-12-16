"""The blocks that open a sprint, assembled.

`PlanPrompt`'s sibling, and deliberately shorter. That one has to
explain how a ticket reads, because it writes tickets; this one stops
at the brief the tickets will later answer to, so `TicketBlock` and
`ExistingBlock` are absent rather than rendered empty.

Same order for the same reason: who you are, what reading the code is
for, who it is for, what this one is for. The fixed blocks sit around
the two that vary, which is what lets a provider cache the prefix.
"""

from __future__ import annotations

from services.developer.planning.team import Team
from services.developer.planning.prompts.anchors import Anchor
from services.developer.planning.prompts.grounding import GroundingBlock
from services.developer.planning.prompts.team import TeamBlock

__all__ = ['ProposalPrompt']


class ProposalPrompt:
    def __init__(
        self, *, anchor: Anchor, turns: int, team: Team | None = None,
    ) -> None:
        self._anchor = anchor
        self._team = TeamBlock(team or Team())
        self._turns = turns

    def build(self) -> str:
        blocks = [
            self._opening(),
            GroundingBlock().render(),
            self._team.render(),
            self._anchor.render(),
            self._closing(),
        ]
        return '\n\n'.join(block for block in blocks if block)

    def _opening(self) -> str:
        return (
            'You are opening the next sprint for the people named '
            'below, working in a checkout of the codebase they build '
            'in.\n'
            '\n'
            'You are not writing tickets. Decide what the sprint is '
            'and write the brief it will be planned against; the '
            'tickets are a later pass that reads this same '
            'repository.\n'
            '\n'
            f'You have about {self._turns} steps and every tool call '
            'spends one. Reading more of a repository is always '
            'possible and is rarely what makes a brief better.'
        )

    def _closing(self) -> str:
        return (
            'WHAT TO RETURN\n'
            '\n'
            '- `name`: what to call the sprint, in their language. A '
            'short phrase, not a code and not a date.\n'
            '- `goal`: one line, the outcome of the sprint. What is '
            'true at the end that is not true now.\n'
            '- `level`: the rung this sprint is pitched at, 1 to 5, '
            'chosen from what the team block says they are working at '
            'and what the code shows they can already do. Omit it to '
            'keep them where they are.\n'
            '- `brief`: the requirements doc every ticket will ladder '
            'up to. Markdown. Say what the users of this product need '
            'and how anyone will know it works — never which files, '
            'functions or libraries do it.\n'
            '- `evidence`: the files you actually opened that shaped '
            'the brief, one line each on why. An audit trail — it is '
            'not part of the brief and the brief may not repeat it.'
        )
