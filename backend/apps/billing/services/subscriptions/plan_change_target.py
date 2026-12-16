from __future__ import annotations

from dataclasses import dataclass

from apps.billing.providers import SubscriptionBilling

__all__ = ['PlanChangeTarget']


@dataclass(frozen=True)
class PlanChangeTarget:
    """A plan change, vetted: the plan, the vendor billing the workspace,
    and what that vendor is asked for (seats on the plan, never trials)."""

    plan: object
    provider: SubscriptionBilling
    terms: dict
