"""`CreditBudgetService` — enforce + meter credit budgets.

Scopes: whole-workspace (`org`), a per-member default (`all_members`),
a specific `member`, a per-project default (`all_projects`), and a
specific `project`. A specific member/project budget overrides the
matching `all_*` default for the same period.

Enforcement is a hard block: `check_result` returns a `QuotaCheckResult`
(allowed=False) for the first budget a charge would exceed, raised as a
402 by the precheck path. `record` meters actual spend into
`CreditBudgetUsage`. For `all_*` budgets the usage row is discriminated
by the acting member/project so each entity gets its own limit.
"""

from __future__ import annotations

from django.db import transaction
from django.db.models import F, Max, Sum

from apps.billing.enums import BudgetScope
from apps.billing.exceptions import QuotaCheckResult
from apps.billing.models import CreditBudget, CreditBudgetUsage
from apps.billing.services.budgets.applied_budget import AppliedBudget
from apps.billing.services.budgets.budget_metrics import MEMBER_BUDGET_METRIC, ORG_BUDGET_METRIC, PROJECT_BUDGET_METRIC
from apps.billing.services.budgets.budget_usage import BudgetUsage
from apps.billing.services.subjects.billing_subject import BillingSubject
from apps.billing.services.usage.periods import Periods

__all__ = ['CreditBudgetService']

_MEMBER_SCOPES = frozenset({BudgetScope.MEMBER, BudgetScope.ALL_MEMBERS})
_PROJECT_SCOPES = frozenset({BudgetScope.PROJECT, BudgetScope.ALL_PROJECTS})


class CreditBudgetService:
    def check_result(
        self, subject: BillingSubject, *, user, project, amount: int,
    ) -> QuotaCheckResult | None:
        """First budget this charge would exceed, as a denial result —
        or None when every applicable budget has room."""
        for applied in self._applicable(subject.organization, user, project):
            spent = self._spent(applied)
            if spent + amount > applied.budget.limit:
                return QuotaCheckResult(
                    allowed=False,
                    metric=self._metric_for(applied.budget),
                    current=spent,
                    limit=applied.budget.limit,
                    plan_slug=subject.subscription.plan_slug,
                    has_topup_option=False,
                    organization=subject.organization,
                    period_kind=applied.budget.period_kind,
                )
        return None

    def record(
        self, subject: BillingSubject, *, user, project, amount: int,
    ) -> None:
        """Meter `amount` credits against every applicable budget's
        current period. Atomic F-expression increment."""
        if amount <= 0:
            return
        with transaction.atomic():
            for applied in self._applicable(subject.organization, user, project):
                period_start = Periods.start_for(applied.budget.period_kind)
                usage, created = CreditBudgetUsage.objects.get_or_create(
                    budget=applied.budget,
                    period_start=period_start,
                    member_user_id=applied.member_user_id,
                    project_id=applied.project_id,
                    defaults={'spent': amount},
                )
                if not created:
                    CreditBudgetUsage.objects.filter(pk=usage.pk).update(
                        spent=F('spent') + amount,
                    )

    def usage_for(self, budget: CreditBudget) -> BudgetUsage:
        """Current-period usage for the CRUD list.

        `total` is what the workspace spent against this budget. For
        `all_*` budgets that is the sum across every metered entity,
        which is why it can exceed `limit` without anyone having hit
        their cap — the limit applies per entity, not to the sum.

        `peak` is the most any single entity spent, so it is the number
        that can honestly be read against `limit`: it answers "is
        anyone about to be cut off?". For specific and org budgets
        there is only one entity, so the two are the same."""
        period_start = Periods.start_for(budget.period_kind)
        rows = CreditBudgetUsage.objects.filter(
            budget=budget, period_start=period_start,
        )
        if budget.scope in (BudgetScope.ALL_MEMBERS, BudgetScope.ALL_PROJECTS):
            # One round-trip for both — the peak is what the progress
            # bar reads, the total is what the caption reads.
            agg = rows.aggregate(total=Sum('spent'), peak=Max('spent'))
            return BudgetUsage(
                total=agg['total'] or 0, peak=agg['peak'] or 0,
            )
        row = rows.filter(member_user__isnull=True, project__isnull=True).first()
        spent = row.spent if row else 0
        return BudgetUsage(total=spent, peak=spent)

    # ── internals ──────────────────────────────────────────────────────

    def _applicable(self, organization, user, project) -> list[AppliedBudget]:
        """Budgets that gate this charge, with `all_*` defaults resolved
        against specific overrides per period."""
        budgets = list(
            CreditBudget.objects.filter(
                organization=organization, is_active=True,
            )
        )
        applied: list[AppliedBudget] = []

        # Whole-workspace caps (every period) — one shared row each.
        applied += [
            AppliedBudget(b, None, None) for b in budgets if b.scope == BudgetScope.ORG
        ]

        if user is not None:
            applied += self._resolve_dimension(
                budgets,
                specific_scope=BudgetScope.MEMBER,
                all_scope=BudgetScope.ALL_MEMBERS,
                match=lambda b: b.member_user_id == user.pk,
                disc_member_id=user.pk,
                disc_project_id=None,
            )
        if project is not None:
            applied += self._resolve_dimension(
                budgets,
                specific_scope=BudgetScope.PROJECT,
                all_scope=BudgetScope.ALL_PROJECTS,
                match=lambda b: b.project_id == project.pk,
                disc_member_id=None,
                disc_project_id=project.pk,
            )
        return applied

    @staticmethod
    def _resolve_dimension(
        budgets, *, specific_scope, all_scope, match,
        disc_member_id, disc_project_id,
    ) -> list[AppliedBudget]:
        """Per period_kind: a matching specific budget wins; otherwise
        the `all_*` default applies, metered per acting entity via the
        discriminator ids."""
        specific = {
            b.period_kind: b
            for b in budgets
            if b.scope == specific_scope and match(b)
        }
        defaults = {
            b.period_kind: b for b in budgets if b.scope == all_scope
        }
        out: list[AppliedBudget] = []
        for period_kind in set(specific) | set(defaults):
            if period_kind in specific:
                out.append(AppliedBudget(specific[period_kind], None, None))
            else:
                out.append(
                    AppliedBudget(defaults[period_kind], disc_member_id, disc_project_id)
                )
        return out

    @staticmethod
    def _spent(applied: AppliedBudget) -> int:
        period_start = Periods.start_for(applied.budget.period_kind)
        row = CreditBudgetUsage.objects.filter(
            budget=applied.budget,
            period_start=period_start,
            member_user_id=applied.member_user_id,
            project_id=applied.project_id,
        ).first()
        return row.spent if row else 0

    @staticmethod
    def _metric_for(budget: CreditBudget) -> str:
        if budget.scope in _MEMBER_SCOPES:
            return MEMBER_BUDGET_METRIC
        if budget.scope in _PROJECT_SCOPES:
            return PROJECT_BUDGET_METRIC
        return ORG_BUDGET_METRIC
