"""`ManualSubscriptionResult` — what `ManualSubscription.subscribe` set: the subscription, and its seats."""

from __future__ import annotations

from dataclasses import dataclass

from apps.billing.models import Subscription

__all__ = ['ManualSubscriptionResult']


@dataclass(frozen=True)
class ManualSubscriptionResult:
    subscription: Subscription
    #: Seats in all; None is no cap.
    seats: int | None
    seats_taken: int
