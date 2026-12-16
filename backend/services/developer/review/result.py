"""`ReviewPass` — what one attempt to review a pull request came to.

There are four ways a pass ends and only one of them is "here are the
findings". Collapsing the rest into `None` was the thing worth fixing:
a caller could not tell a branch that had not moved from an agent that
fell over, so it reported the wrong reason to the person waiting and
recorded the wrong verdict — or none.

Carries the head it read, because everything downstream needs it and
re-fetching the pull request to ask again invites the two answers to
disagree.
"""

from __future__ import annotations

from dataclasses import dataclass

from services.developer.review.findings import FindingsResponse

__all__ = ['ReviewPass']


@dataclass(frozen=True, slots=True)
class ReviewPass:
    #: The pull request could not be read at all.
    UNAVAILABLE = 'pr_unavailable'
    #: The branch is still on the commit the last round read.
    STANDSTILL = 'no_changes'
    #: The agent ran and gave us nothing usable.
    UNREAD = 'agent_failed'
    #: Another worker holds this project's checkout. There is one
    #: directory per project and the agent reads it for the whole run,
    #: so the two cannot overlap. Retryable, unlike the rest.
    BUSY = 'checkout_busy'
    #: The organisation cannot pay for the run. Checked before it
    #: starts: a review is minutes of agent time, and finding out
    #: afterwards means having spent it anyway.
    UNAFFORDABLE = 'insufficient_credit'

    findings: FindingsResponse | None = None
    reason: str = ''
    head_sha: str = ''
    head_branch: str = ''
    pr_url: str = ''
    #: What to say instead, when the pass was declined rather than
    #: failed. Only the standstill path sets it.
    note: str = ''

    #: How many of the last round's findings this push did not touch,
    #: and how many it left to touch. Both, because one without the
    #: other says nothing: two of two is a different account of
    #: somebody than two of nine.
    unaddressed: int = 0
    prior_findings: int = 0

    @property
    def ok(self) -> bool:
        return self.findings is not None

    @property
    def stood_still(self) -> bool:
        return self.reason == self.STANDSTILL

    @property
    def declined(self) -> bool:
        """The pass never started, as opposed to running and failing.

        The distinction is what a round means. `UNREAD` says the
        reviewer read the change and could not finish, which the done
        gate must know about. These two say it never looked — the
        checkout was in use, or nobody could pay — and recording that
        as `incomplete` blames the reviewer for something that is not
        about the code at all.
        """
        return self.reason in (self.BUSY, self.UNAFFORDABLE)
