"""`UsageCounter` — per-metric, per-period usage tally for a billing
subject.

One row per `(organization, metric, period_kind, period_start,
scope_id)`. The `scope_id` field is only used by per-project sprint
metering today (`metric='sprints'`, `scope_id=project_id`);
everything else leaves it null. Periods are bucketed by `period_kind`:

  - `day` — calendar day in the subject's relevant timezone.
  - `month` — calendar month from `period_start`.
  - `lifetime` — single row per (subject, metric); never resets.

QuotaService writes via `F('count') + amount` so concurrent consumes
don't double-count.
"""

from __future__ import annotations

from django.db import models
from django.db.models import Q

from utils.models import BaseModel

from apps.billing.enums import PeriodKind, UsageMetric


class UsageCounter(BaseModel):
    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.CASCADE,
        related_name='usage_counters',
    )

    metric = models.CharField(max_length=40, choices=UsageMetric.choices)
    period_kind = models.CharField(max_length=20, choices=PeriodKind.choices)
    period_start = models.DateTimeField()
    period_end = models.DateTimeField(null=True, blank=True)
    count = models.PositiveIntegerField(default=0)

    # Used only for per-project sprint metering today. Other metrics
    # leave it null. Indexed alongside the org so quota lookups stay
    # O(1).
    scope_id = models.UUIDField(null=True, blank=True)

    class Meta:
        indexes = [
            models.Index(fields=['organization', 'metric', 'period_kind', 'period_start']),
        ]
        constraints = [
            # One row per (org, metric, period, scope). SQLite enforces
            # NULL != NULL in unique constraints so the scope_id
            # distinction works naturally.
            models.UniqueConstraint(
                fields=['organization', 'metric', 'period_kind', 'period_start', 'scope_id'],
                name='unique_org_usage_period_scope',
                condition=Q(organization__isnull=False),
            ),
        ]

    def __str__(self) -> str:
        return (
            f'Usage({self.organization.slug}, '
            f'{self.metric}/{self.period_kind}={self.count})'
        )
