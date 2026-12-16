"""`PreviewUsage` — how many of a workspace's previews are live, against
the most its plan allows at once."""

from __future__ import annotations

from dataclasses import dataclass

from apps.previews.services.environments.preview_plan import PreviewPlan

__all__ = ['PreviewUsage']


@dataclass(frozen=True)
class PreviewUsage:
    running: int
    #: None is no limit.
    limit: int | None

    @classmethod
    def for_organization(cls, organization) -> 'PreviewUsage':
        from apps.billing.services import BillingSubjectService, PlanService

        subject = BillingSubjectService().for_organization(organization)
        plan = PlanService().get_plan_for(subject) if subject.has_subscription else None
        return cls(running=PreviewPlan.live_in(organization.pk), limit=plan.max_live_previews if plan else None)
