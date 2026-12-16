"""`PlanService` — resolve a billing subject's current `PlanDefinition`.

Thin wrapper around `subject.subscription.plan_slug → catalog`. Lives
here (not as a method on `Subscription`) so future caching (e.g.
request-scoped memoization) has somewhere to land.
"""

from __future__ import annotations

from apps.billing.plans import PlanDefinition, get_plan
from apps.billing.services.subjects.billing_subject import BillingSubject


class PlanService:
    def get_plan_for(self, subject: BillingSubject) -> PlanDefinition:
        return get_plan(subject.subscription.plan_slug)
