"""`CreditSource`: where a workspace's AI work is paid from. `CreditSources` picks one."""

from __future__ import annotations

from abc import ABC, abstractmethod

from apps.billing.enums import PeriodKind, UsageMetric
from apps.billing.exceptions import QuotaCheckResult
from apps.billing.services.plans.plan_service import PlanService
from apps.billing.services.quota.limit_resolver import LimitResolver
from apps.billing.services.subjects.billing_subject import BillingSubject
from apps.billing.services.usage.usage_repo import UsageRepo

__all__ = ['CreditSource']


class CreditSource(ABC):
    #: Whether buying credits lifts this source's refusals.
    has_topup_option = True

    def __init__(self, subject: BillingSubject) -> None:
        self._subject = subject
        self._usage = UsageRepo()

    @abstractmethod
    def check(self, amount: int) -> QuotaCheckResult:
        """Whether it can pay for `amount` credits now, taking none."""

    @abstractmethod
    def spend(self, amount: int) -> int:
        """Pay for work already done, as far as it can; the credits it could not."""

    @property
    def _plan(self):
        return PlanService().get_plan_for(self._subject)

    @property
    def _used_this_month(self) -> int:
        return self._usage.current(self._subject, UsageMetric.AI_CREDITS, period_kind=PeriodKind.MONTH)

    def _count(self, amount: int) -> None:
        self._usage.increment(self._subject, UsageMetric.AI_CREDITS, amount, period_kind=PeriodKind.MONTH)

    def _result(self, *, current: int, limit: int | None, allowed: bool) -> QuotaCheckResult:
        return LimitResolver.build_result(
            plan=self._plan, metric=UsageMetric.AI_CREDITS, current=current, limit=limit, allowed=allowed,
            has_topup_option=self.has_topup_option, organization=self._subject.organization,
        )
