"""`QuotaService`: what a workspace's plan, credits and budgets let it do."""

from __future__ import annotations

from collections.abc import Callable

from django.conf import settings
from django.utils import timezone

from apps.billing.enums import PeriodKind
from apps.billing.exceptions import QuotaCheckResult, QuotaExceeded
from apps.billing.mode import plan_limits_enforced_for
from apps.billing.services.budgets.credit_budget_service import CreditBudgetService
from apps.billing.services.credits.sources.credit_sources import CreditSources
from apps.billing.services.credits.sources.uncapped_credits import UncappedCredits
from apps.billing.services.credits.sources.wallet_credits import WalletCredits
from apps.billing.services.plans.plan_service import PlanService
from apps.billing.services.quota.limit_resolver import LimitResolver
from apps.billing.services.subjects.billing_subject import BillingSubject
from apps.billing.services.subscriptions.workspace_standing import WorkspaceStanding
from apps.billing.services.usage.usage_repo import UsageRepo

__all__ = ['QuotaService']


class QuotaService:
    def __init__(self) -> None:
        self._budgets = CreditBudgetService()

    def current_usage(
        self, subject: BillingSubject, metric: str, *, period_kind: str = PeriodKind.LIFETIME, scope_id=None,
    ) -> int:
        return UsageRepo().current(subject, metric, period_kind=period_kind, scope_id=scope_id)

    def require_under(
        self, subject: BillingSubject, metric: str, limit: int | None, count: Callable[[], int],
    ) -> None:
        """One more against a plan's cap whose count its owner keeps (live
        previews). `limit` None is unlimited; `count` only runs when there
        is a cap to hold it to."""
        if not plan_limits_enforced_for(subject.organization) or not subject.has_subscription or limit is None:
            return
        current = count()
        if current < limit or self._is_grandfathered(subject):
            return
        raise QuotaExceeded(LimitResolver.build_result(
            plan=PlanService().get_plan_for(subject), metric=metric, current=current, limit=limit,
            allowed=False, organization=subject.organization,
        ))

    def check_ai_credits_available(
        self, subject: BillingSubject, amount: int, *, user=None, project=None,
    ) -> QuotaCheckResult:
        """Whether `amount` credits can be spent now, taking none. Raises the workspace's standing refusal when its
        plan has lapsed and the credits it bought don't cover it."""
        if not settings.BILLING_ENABLED:
            return UncappedCredits(subject).check(amount)
        standing = WorkspaceStanding(subject)
        if standing.refusal is not None and not WalletCredits(subject).can_afford(amount):
            raise standing.refusal
        over_budget = self._budgets.check_result(subject, user=user, project=project, amount=amount)
        return over_budget or CreditSources.for_standing(standing).check(amount)

    def spend_ai_credits(self, subject: BillingSubject, amount: int, *, user=None, project=None) -> int:
        """Pay for AI work already done, and count it against the workspace's budgets. Never raises: the refusal
        was at `check_ai_credits_available`. Answers the credits that could not be taken."""
        if not settings.BILLING_ENABLED:
            return 0
        overrun = CreditSources.for_standing(WorkspaceStanding(subject)).spend(amount)
        self._budgets.record(subject, user=user, project=project, amount=amount)
        return overrun

    @staticmethod
    def _is_grandfathered(subject: BillingSubject) -> bool:
        until = subject.subscription.grandfathered_until
        return until is not None and until > timezone.now()
