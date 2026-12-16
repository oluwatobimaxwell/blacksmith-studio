"""`SprintProposer` — one pass over a checkout that comes back with a
sprint's name, goal and brief.

`SprintPlanner`'s sibling, and the pass that runs before it. Same
shape for the same reasons: read the repository, answer in a schema
the CLI enforces, return the answer rather than writing it, and let
whoever asked decide what to keep.

Separate from the planner rather than a mode of it. The two answer
different questions — what is this sprint, and what does it take — and
a planner that sometimes returned no tickets would need every caller
to know which kind of run it had asked for.
"""

from __future__ import annotations

import logging
from pathlib import Path

from services.developer.claude_code.client import ClaudeCode
from services.developer.spend import Spend
from services.developer.planning.outcome import ProposalPass
from services.developer.planning.plan import SprintProposal
from services.developer.planning.prompts import Anchor, ProposalPrompt
from services.developer.planning.team import Team

__all__ = ['SprintProposer']

logger = logging.getLogger(__name__)

UNREADABLE = 'The proposal came back in a shape we could not read.'

#: Enough to read a repository and write one brief. Roughly what a
#: planning pass spends before it starts writing tickets, which is the
#: same work.
TURNS = 12


class SprintProposer:
    def __init__(
        self,
        *,
        cwd: Path,
        spend: Spend | None = None,
        turns: int = TURNS,
        agent: ClaudeCode | None = None,
    ) -> None:
        self._cwd = cwd
        self._turns = turns
        self._agent = agent or ClaudeCode()
        self._spend = spend or Spend()

    def run(
        self, *, anchor: Anchor, team: Team | None = None,
    ) -> ProposalPass:
        """Open the sprint this anchor describes, for this team."""
        answer = self._agent.ask_json(
            cwd=self._cwd,
            prompt=ProposalPrompt(
                anchor=anchor, team=team, turns=self._turns,
            ).build(),
            schema=SprintProposal.schema_for(),
            **self._spend.kwargs,
        )
        if answer is None:
            logger.warning('proposal: nothing returned for %s', self._cwd)
            return ProposalPass.refused()
        return self._validated(answer)

    def _validated(self, answer: object) -> ProposalPass:
        """The shape is the CLI's job; that it parses into ours is not.

        Nothing else is checked here. `SprintProposal` refuses a blank
        field and the schema refuses a brief too short to be one, so a
        proposal that validates is one somebody can read.
        """
        try:
            proposal = SprintProposal.model_validate(answer)
        except Exception:
            logger.exception('proposal: unreadable answer for %s', self._cwd)
            return ProposalPass.refused(UNREADABLE)

        logger.info(
            'proposal: "%s" for %s, from %d files',
            proposal.name, self._cwd, len(proposal.evidence),
        )
        return ProposalPass.proposed(proposal)
