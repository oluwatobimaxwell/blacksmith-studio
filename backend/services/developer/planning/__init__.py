"""Planning a sprint by reading the codebase it will be built in.

Internal to the developer — reached through `ProjectSandboxDev`, which
makes the checkout current before anything here reads it.

  proposer.py SprintProposer — one pass; what the sprint is
  planner.py  SprintPlanner — one pass over a checkout; a sprint back,
              or one ticket when the config says one
  config.py   PlanConfig    — how many tickets, and how many steps
  outcome.py  PlanPass / ProposalPass — what one attempt came to
  plan/       the shape the agent is held to
  prompts/    what it is asked, block by block
  team/       who it is for, and who takes what

Nothing here imports a Django model. Anchors take rendered text and
the plan comes back as pydantic; the app maps it to rows.
"""

from .config import PlanConfig
from .outcome import PlanPass, ProposalPass
from .plan import (
    Domain,
    Evidence,
    PlannedTask,
    Priority,
    SprintPlan,
    SprintProposal,
)
from .planner import SprintPlanner
from .proposer import SprintProposer
from .prompts import (
    Anchor,
    AskAnchor,
    BriefAnchor,
    CompetencyAnchor,
    ExistingTicket,
    FeatureAnchor,
    ProposalAnchor,
)
from .team import Member, Team

__all__ = [
    'Anchor',
    'AskAnchor',
    'BriefAnchor',
    'CompetencyAnchor',
    'Domain',
    'Evidence',
    'ExistingTicket',
    'FeatureAnchor',
    'Member',
    'PlanConfig',
    'PlanPass',
    'PlannedTask',
    'Priority',
    'ProposalAnchor',
    'ProposalPass',
    'SprintPlan',
    'SprintPlanner',
    'SprintProposal',
    'SprintProposer',
    'Team',
]
