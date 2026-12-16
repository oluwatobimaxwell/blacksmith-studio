"""`FreePlan` — the plan a workspace of a given kind falls back to when
it has no paid one, after a trial or a cancelled plan. Kinds without
one expire instead."""

from __future__ import annotations

from apps.billing.defaults import FREE_PLAN_SLUGS
from apps.billing.plans import PlanCatalog
from apps.billing.plans.definitions import PlanDefinition

__all__ = ['FreePlan']


class FreePlan:
    @staticmethod
    def slug_for(organization) -> str | None:
        return FREE_PLAN_SLUGS.get(organization.kind)

    @classmethod
    def for_organization(cls, organization) -> PlanDefinition | None:
        slug = cls.slug_for(organization)
        return PlanCatalog.get(slug) if slug else None

    @classmethod
    def after_trial(cls, subscription) -> PlanDefinition | None:
        """The free plan this trial falls to when it ends; none when a
        paid subscription takes over or the kind has no free plan."""
        if subscription.provider_subscription_id:
            return None
        return cls.for_organization(subscription.organization)
