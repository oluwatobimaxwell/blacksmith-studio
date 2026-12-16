"""The transitions there is no going back from.

Each gate guards a promise made to the apprentice: that "in review"
means somebody is reading it, and that "done" means the work was
accepted and the person who did it can account for it. None of it is
the reviewer's job — they run on the transition, before any of this
reaches a worker.

  base.py          Gate            — how a refusal is delivered
  in_review.py     InReviewGate    — is there anything to review?
  closable_pr.py   ClosablePrGate  — is the PR in a state that can close?
  ci.py            CiGate          — have its CI checks passed?
  done.py          DoneGate        — was the work accepted?
"""

from .base import Gate
from .ci import CiGate
from .closable_pr import ClosablePrGate
from .done import DoneGate, DoneGateError
from .in_review import InReviewGate, InReviewGateError

__all__ = [
    'CiGate',
    'ClosablePrGate',
    'DoneGate',
    'DoneGateError',
    'Gate',
    'InReviewGate',
    'InReviewGateError',
]
