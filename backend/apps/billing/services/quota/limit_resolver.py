"""`LimitResolver`: a quota's answer, with the plan to move up to when it is a refusal."""

from __future__ import annotations

from apps.billing.exceptions import QuotaCheckResult
from apps.billing.plans import PlanCatalog


class LimitResolver:
    @staticmethod
    def build_result(
        *,
        plan,
        metric: str,
        current: int,
        limit: int | None,
        allowed: bool,
        has_topup_option: bool = False,
        organization=None,
    ) -> QuotaCheckResult:
        return QuotaCheckResult(
            allowed=allowed,
            metric=metric,
            current=current,
            limit=limit,
            plan_slug=plan.slug,
            # The "you've hit your limit, upgrade to X" banner's X: the
            # next plan up for the same kind of workspace.
            suggested_plan_slug=PlanCatalog.upgrade_for(plan.slug),
            has_topup_option=has_topup_option,
            organization=organization,
        )
