"""Asking for a code review, and refusing to ask for a pointless one.

The review itself lives in `services.developer` — it needs a checkout,
a credential and an agent, none of which belong to a Django app. What
lives here is everything the app has to decide before a worker is
involved:

  target.py             ReviewTarget     — which task owns this PR
  cancelled_round.py    CancelledRound   — the pass somebody called off
  dispatch.py           ReviewDispatch   — the one place a pass is queued
  review_plan.py        ReviewPlan       — whether the plan has code review
  review_freshness.py   ReviewFreshness  — whether the approval is of the current commit
  merged_pr_done.py     MergedPrDone     — Done without the checks, once GitHub has merged
  gates/                the transitions there is no going back from

`ReviewTarget` is where the shape of the whole thing shows. The
reviewer judges a change against the ticket it was meant to deliver,
so a review is asked for on a task, never on a bare pull request
number — and a pull request nobody's ticket owns cannot be reviewed at
all, because there is nothing to judge it against.
"""

from .cancelled_round import CancelledRound
from .dispatch import ReviewDispatch
from .gates import (
    CiGate,
    ClosablePrGate,
    DoneGate,
    DoneGateError,
    InReviewGate,
    InReviewGateError,
)
from .merged_pr_done import MergedPrDone
from .review_freshness import ReviewFreshness
from .review_plan import ReviewPlan
from .target import ReviewTarget

__all__ = [
    'CiGate',
    'CancelledRound',
    'ClosablePrGate',
    'DoneGate',
    'DoneGateError',
    'InReviewGate',
    'InReviewGateError',
    'MergedPrDone',
    'ReviewDispatch',
    'ReviewFreshness',
    'ReviewPlan',
    'ReviewTarget',
]
