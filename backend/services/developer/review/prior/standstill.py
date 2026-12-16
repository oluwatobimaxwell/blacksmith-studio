"""`Standstill` — the branch has not moved since we last read it.

Worth its own name because the honest answer to "review this again"
is sometimes "there is nothing to read". Running the pass anyway
spends minutes to reproduce the previous result, and the apprentice
learns nothing except that the button appears to work.

Two facts, not one. The commit has to be the one we read *and* that
reading has to have produced something — a round stamped `incomplete`
was written by a pass that failed, and it sits on the same sha as a
successful one would.

Comparing shas alone deadlocked exactly there: a review that fell over
recorded its round, and every later request saw a round at the current
head and declined to re-read. The apprentice pushes nothing (there is
nothing to fix), asks again, and is told nothing has changed — forever,
on a pull request that was never actually reviewed.

Pure. Detecting it is two comparisons; what Lars says about it is
`StandstillNote`, and what happens next is the reviewer's call.
"""

from __future__ import annotations

from apps.github.models import ReviewResult

__all__ = ['Standstill']

#: Rounds that actually delivered a review. `pending` is one still in
#: flight and `incomplete` is one that failed — neither read the code,
#: so neither is a reason to refuse reading it now.
LANDED = frozenset({
    ReviewResult.APPROVED,
    ReviewResult.CHANGES_REQUESTED,
})


class Standstill:
    @staticmethod
    def reached(prior_round, head_sha: str) -> bool:
        """True when a review of this exact commit already landed.

        Both halves matter. The sha alone says we have been here
        before; the result says whether anything came of it.
        """
        if prior_round is None or not head_sha:
            return False
        if prior_round.commit_sha != head_sha:
            return False
        return prior_round.result in LANDED
