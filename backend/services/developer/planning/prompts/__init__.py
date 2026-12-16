"""What we say to the agent, one block per module.

  plan.py       PlanPrompt     — the blocks, assembled
  proposal.py   ProposalPrompt — the same, for the pass that opens one
  grounding.py  GroundingBlock — what reading the repository decides
  team.py       TeamBlock      — who it is for, and who takes what
  existing.py   ExistingBlock  — what the sprint already holds
  ticket.py     TicketBlock    — how one ticket reads
  anchors/      what this particular sprint is for
"""

from .anchors import (
    Anchor,
    AskAnchor,
    BriefAnchor,
    CompetencyAnchor,
    FeatureAnchor,
    ProposalAnchor,
)
from .existing import ExistingBlock, ExistingTicket
from .grounding import GroundingBlock
from .plan import PlanPrompt
from .proposal import ProposalPrompt
from .team import TeamBlock
from .ticket import TicketBlock

__all__ = [
    'Anchor',
    'AskAnchor',
    'BriefAnchor',
    'CompetencyAnchor',
    'ExistingBlock',
    'ExistingTicket',
    'FeatureAnchor',
    'GroundingBlock',
    'PlanPrompt',
    'ProposalAnchor',
    'ProposalPrompt',
    'TeamBlock',
    'TicketBlock',
]
