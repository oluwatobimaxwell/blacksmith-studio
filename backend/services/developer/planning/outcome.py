"""What one attempt to plan a sprint came to.

There are several ways a run ends and only one of them is "here is
the plan". Collapsing the rest into `None` is the mistake the reviewer
already made and had to undo: a caller could not tell a checkout
somebody else was using from an agent that fell over, so it told the
person waiting the wrong thing.

Whoever pressed Plan is owed the difference. `reason` is written for
them, not for a log.

Three, not four. A run that spends its turn budget is the ending most
worth naming — a plan truncated mid-ticket is the failure this package
was sized against — but it cannot be seen from here yet: `ask_json`
returns `None` for a cut-short run and for a sidecar that never
answered alike, and says so in its own docstring. Until it can report
`stopped`, both arrive as `refused`, and the reason below says so
rather than guessing.
"""

from __future__ import annotations

from dataclasses import dataclass

from services.developer.planning.plan import SprintPlan, SprintProposal

__all__ = ['PlanPass', 'ProposalPass']

BUSY = (
    'Another job is using this checkout right now. Try again in a few '
    'minutes.'
)
NO_ANSWER = (
    'The plan could not be completed. It may have run out of steps '
    'before finishing, or the agent may not have been reachable — '
    'nothing was saved either way. Try again, or narrow what the '
    'sprint is meant to cover.'
)


@dataclass(frozen=True)
class PlanPass:
    plan: SprintPlan | None = None
    #: Empty on success. Otherwise a sentence someone can act on.
    reason: str = ''

    @property
    def ok(self) -> bool:
        return self.plan is not None

    @classmethod
    def planned(cls, plan: SprintPlan) -> 'PlanPass':
        return cls(plan=plan)

    @classmethod
    def busy(cls) -> 'PlanPass':
        """The checkout is held. Not a failure — a later."""
        return cls(reason=BUSY)

    @classmethod
    def refused(cls, reason: str = NO_ANSWER) -> 'PlanPass':
        """No plan came back, or the one that did could not be read.
        A half-written plan is not a plan, so none is kept."""
        return cls(reason=reason)



@dataclass(frozen=True)
class ProposalPass:
    """The same three endings, for the pass that opens a sprint.

    Its own type rather than a `PlanPass` carrying either payload: the
    two passes answer different questions and a caller that could not
    tell which it held would have to check.
    """

    proposal: SprintProposal | None = None
    #: Empty on success. Otherwise a sentence someone can act on.
    reason: str = ''

    @property
    def ok(self) -> bool:
        return self.proposal is not None

    @classmethod
    def proposed(cls, proposal: SprintProposal) -> 'ProposalPass':
        return cls(proposal=proposal)

    @classmethod
    def busy(cls) -> 'ProposalPass':
        return cls(reason=BUSY)

    @classmethod
    def refused(cls, reason: str = NO_ANSWER) -> 'ProposalPass':
        return cls(reason=reason)
