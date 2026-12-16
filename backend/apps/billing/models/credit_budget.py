"""`CreditBudget` — a cap on AI credit spend within a period (day or
month), scoped to the whole workspace, all members (per-member default),
a specific member, all projects (per-project default), or a specific
project. A specific member/project budget overrides the matching
`all_members` / `all_projects` default for the same period.

Enforced at AI-call time (hard block, 402) by `CreditBudgetService`,
which meters spend into `CreditBudgetUsage` rows. For `all_members` /
`all_projects` budgets the usage is metered *per entity* (each member /
project gets its own limit under the default), so a usage row carries
the acting member/project as a discriminator. Spend is tracked per
budget (not on `UsageCounter`) because member budgets key on
`CustomUser` — an integer pk — while `UsageCounter.scope_id` is a UUID.
"""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.billing.enums import BudgetScope, PeriodKind


class CreditBudget(BaseModel):
    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.CASCADE,
        related_name='credit_budgets',
    )

    scope = models.CharField(
        max_length=20,
        choices=BudgetScope.choices,
        default=BudgetScope.ORG,
    )
    # Set only for scope=member / scope=project respectively (enforced by
    # the check constraint). Null for org / all_members / all_projects.
    member_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='credit_budgets',
    )
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='credit_budgets',
    )

    # Reset cadence — `day` or `month` (lifetime is accepted but the UI
    # only offers day/month).
    period_kind = models.CharField(
        max_length=20,
        choices=PeriodKind.choices,
        default=PeriodKind.MONTH,
    )
    limit = models.PositiveIntegerField()
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='+',
    )

    class Meta:
        ordering = ['-created_at']
        constraints = [
            # member_user is set iff scope=member; project iff scope=
            # project; the three "aggregate" scopes carry neither.
            models.CheckConstraint(
                check=(
                    (
                        models.Q(scope='member')
                        & models.Q(member_user__isnull=False)
                        & models.Q(project__isnull=True)
                    )
                    | (
                        models.Q(scope='project')
                        & models.Q(project__isnull=False)
                        & models.Q(member_user__isnull=True)
                    )
                    | (
                        models.Q(scope__in=['org', 'all_members', 'all_projects'])
                        & models.Q(member_user__isnull=True)
                        & models.Q(project__isnull=True)
                    )
                ),
                name='credit_budget_scope_consistent',
            ),
            # `nulls_distinct=False` so org / all_members / all_projects
            # budgets (which carry null member+project) can't be created
            # twice for the same period — Postgres would otherwise treat
            # each null as distinct and allow duplicates.
            models.UniqueConstraint(
                fields=[
                    'organization', 'scope', 'member_user', 'project',
                    'period_kind',
                ],
                name='credit_budget_unique_scope_period',
                nulls_distinct=False,
            ),
        ]

    def __str__(self) -> str:
        target = self.member_user_id or self.project_id or ''
        return (
            f'CreditBudget({self.scope}{f":{target}" if target else ""}, '
            f'{self.period_kind}, limit={self.limit})'
        )


class CreditBudgetUsage(BaseModel):
    """Spend against one budget within one period window. `period_start`
    is `Periods.start_for(budget.period_kind)` — a new row per day/month.

    For `all_members` / `all_projects` budgets, `member_user` / `project`
    discriminate the acting entity so each gets its own per-period limit.
    Null discriminators = the single row of a specific/org budget.
    """

    budget = models.ForeignKey(
        CreditBudget,
        on_delete=models.CASCADE,
        related_name='usages',
    )
    period_start = models.DateTimeField()
    member_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='+',
    )
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='+',
    )
    spent = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['budget', 'period_start', 'member_user', 'project'],
                name='credit_budget_usage_unique_period',
            ),
        ]

    def __str__(self) -> str:
        return f'CreditBudgetUsage(budget={self.budget_id}, spent={self.spent})'
