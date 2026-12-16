"""The four blocks, assembled.

Order is the argument: who you are, what reading the code is for, who
the sprint is for, what this particular sprint is for, and how a
ticket reads. The two blocks that vary between runs — the team and the
anchor — sit in the middle, with the fixed ones around them, which is
what lets a provider cache the prefix.
"""

from __future__ import annotations

from services.developer.planning.config import PlanConfig
from services.developer.planning.team import Team
from services.developer.planning.prompts.anchors import Anchor
from services.developer.planning.prompts.existing import ExistingBlock, ExistingTicket
from services.developer.planning.prompts.grounding import GroundingBlock
from services.developer.planning.prompts.team import TeamBlock
from services.developer.planning.prompts.ticket import TicketBlock

__all__ = ['PlanPrompt']


class PlanPrompt:
    def __init__(
        self,
        *,
        anchor: Anchor,
        ticket_rules: str,
        config: PlanConfig,
        team: Team | None = None,
        existing: tuple[ExistingTicket, ...] = (),
    ) -> None:
        self._anchor = anchor
        self._ticket = TicketBlock(ticket_rules)
        self._team = TeamBlock(team or Team())
        self._existing = ExistingBlock(existing)
        #: One object rather than the three facts read off it. They
        #: were passed separately once, and a caller could say "exactly
        #: 1" in one and "a sprint" in another.
        self._config = config

    def build(self) -> str:
        blocks = [
            self._opening(),
            GroundingBlock().render(),
            self._team.render(),
            self._anchor.render(),
            self._existing.render(),
            self._ticket.render(),
            self._closing(),
        ]
        return '\n\n'.join(block for block in blocks if block)

    def _opening(self) -> str:
        what = (
            'writing one ticket for the sprint the people named below '
            'are in'
            if self._config.is_one_ticket else
            'planning the next sprint for the people named below'
        )
        return (
            f'You are {what}, working in a checkout of the codebase '
            'they build in.\n'
            '\n'
            f'You have about {self._config.turns} steps and every tool call '
            'spends one. Reading more of a repository is always '
            'possible and is rarely what makes a plan better.'
        )

    def _closing(self) -> str:
        lines = ['WHAT TO RETURN', '']
        if self._anchor.writes_brief:
            lines.append(
                '- `goal`: one line, the outcome of the sprint.\n'
                '- `brief`: the requirements doc every ticket ladders '
                'up to. Markdown.'
            )
        # A run given a brief has no `goal`/`brief` in its schema at
        # all, so there is nothing to tell it to leave empty.
        tasks = (
            '- `tasks`: exactly one, with the `assignee` handle of '
            'whoever takes it.\n'
            if self._config.is_one_ticket else
            f'- `tasks`: {self._config.task_count()}, in the order they '
            'should be done, each with the `assignee` handle of whoever '
            'takes it.\n'
        )
        lines.append(
            tasks
            + '- `evidence`: the files you actually opened that shaped '
            'the plan, one line each on why. An audit trail — it is '
            'not part of any ticket and no ticket may repeat it.'
        )
        return '\n'.join(lines)
