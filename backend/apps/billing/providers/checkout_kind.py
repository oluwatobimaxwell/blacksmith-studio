from __future__ import annotations

from enum import StrEnum

__all__ = ['CheckoutKind']


class CheckoutKind(StrEnum):
    """What a vendor checkout pays for: written to its metadata when it is
    made, and read back off the webhook to know what to do with it."""

    CREDITS = 'credits'
    SUBSCRIPTION = 'subscription'
    #: What a dearer plan costs today; the change is made once it is paid.
    PLAN_CHANGE = 'plan_change'
    EXTRA_TRIALS = 'extra_trials'
