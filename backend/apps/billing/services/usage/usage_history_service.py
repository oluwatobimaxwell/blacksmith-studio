"""`UsageHistoryService` — read model for the billing "Usage" page.

Rolls the raw `LLMUsage` ledger (one row per LLM call) into the three
shapes that page needs, all scoped to one organization + date range:

  * `series`   — a gap-filled time series of credits/events per bucket,
                 for the histogram. Bucket size adapts to the span
                 (day → week → month) so a wide range stays legible.
  * `by_kind`  — credits/events grouped by call kind, for the breakdown.
  * `events`   — the newest rows themselves (paginated), for the table.

`credits_charged` is token-derived (see the model note), so these
numbers reflect metered LLM spend — flat per-action fees (sprint plan,
project planning) are billed separately and don't appear per-row.
"""

from __future__ import annotations

from django.db.models import Count, Q, Sum
from django.db.models.functions import Coalesce

from apps.ai.models import LLMUsage, LLMUsageKind
from apps.billing.services.usage.usage_history_query import UsageHistoryQuery
from utils import time_buckets

__all__ = ['UsageHistoryService']

SPENT = {'credits': Coalesce(Sum('credits_charged'), 0), 'events': Count('id')}


class UsageHistoryService:
    def build(self, query: UsageHistoryQuery) -> dict:
        base = self._base_queryset(query)
        granularity = time_buckets.granularity_for(query.date_from, query.date_to)
        totals = self._totals(base)
        return {
            'date_from': query.date_from,
            'date_to': query.date_to,
            'granularity': granularity,
            'totals': totals,
            'series': self._series(base, query, granularity),
            'by_kind': self._by_kind(base),
            'by_member': self._by_member(base),
            'events': self._events(base, query),
            'has_more': totals['events'] > query.offset + query.limit,
        }

    # ── querysets ────────────────────────────────────────────────────

    @staticmethod
    def _base_queryset(query: UsageHistoryQuery):
        # Attribute a row to the org either by its denormalized
        # `organization` FK OR by its project's org. The FK is the fast
        # path, but it isn't always populated (older rows, or calls made
        # without an org in scope) — the project fallback makes the page
        # resilient to that. A usage row has at most one project, so the
        # OR can't fan out into duplicates.
        qs = LLMUsage.objects.filter(
            Q(organization_id=query.organization_id)
            | Q(project__organization_id=query.organization_id),
            created_at__date__gte=query.date_from,
            created_at__date__lte=query.date_to,
        )
        if query.kind:
            qs = qs.filter(kind=query.kind)
        return qs

    @staticmethod
    def _totals(base) -> dict:
        # Deliberately credits + events only — `provider_cost_usd_micros`
        # is our COGS and must not leak to the customer-facing payload.
        row = base.aggregate(**SPENT)
        return {'credits': row['credits'], 'events': row['events']}

    @staticmethod
    def _by_kind(base) -> list[dict]:
        rows = (
            base.values('kind')
            .annotate(**SPENT)
            .order_by('-credits')
        )
        labels = dict(LLMUsageKind.choices)
        return [
            {
                'kind': row['kind'],
                'label': labels.get(row['kind'], row['kind']),
                'credits': row['credits'],
                'events': row['events'],
            }
            for row in rows
        ]

    @classmethod
    def _by_member(cls, base) -> list[dict]:
        rows = (
            base.values(
                'user_id',
                'user__first_name',
                'user__last_name',
                'user__email',
            )
            .annotate(**SPENT)
            .order_by('-credits')
        )
        members = []
        for row in rows:
            members.append({
                'user_id': row['user_id'],
                'name': cls._name(row['user__first_name'], row['user__last_name'], row['user__email']) or 'System',
                'credits': row['credits'],
                'events': row['events'],
            })
        return members

    def _series(self, base, query: UsageHistoryQuery, granularity: str) -> list[dict]:
        trunc = time_buckets.trunc_for(granularity)
        rows = (
            base.annotate(bucket=trunc('created_at'))
            .values('bucket')
            .annotate(**SPENT)
        )
        by_bucket = {
            time_buckets.as_bucket_date(row['bucket']): (row['credits'], row['events'])
            for row in rows
            if row['bucket'] is not None
        }
        return [
            {'bucket': bucket, 'credits': credits, 'events': events}
            for bucket, (credits, events) in time_buckets.gap_fill(
                by_bucket, query.date_from, query.date_to, granularity,
                default=lambda: (0, 0),
            )
        ]

    @classmethod
    def _events(cls, base, query: UsageHistoryQuery) -> list[dict]:
        labels = dict(LLMUsageKind.choices)
        rows = base.select_related('user', 'project').order_by('-created_at')[
            query.offset : query.offset + query.limit
        ]
        events = []
        for row in rows:
            events.append({
                'id': row.id,
                'created_at': row.created_at,
                'kind': row.kind,
                'label': labels.get(row.kind, row.kind),
                'credits_charged': row.credits_charged or 0,
                'project_name': row.project.name if row.project_id else None,
                'member_name': cls._name(row.user.first_name, row.user.last_name, row.user.email) if row.user_id else None,
                # What the call actually spent, for the row opened.
                # Neither `provider_cost_usd_micros` nor `model` joins
                # it: the first is our COGS, the second is which
                # vendor we buy from. What the payer is owed is what
                # their call read and wrote.
                'input_tokens': row.input_tokens,
                'output_tokens': row.output_tokens,
                'cached_input_tokens': row.cached_input_tokens,
                'cache_creation_input_tokens': row.cache_creation_input_tokens,
            })
        return events

    @staticmethod
    def _name(first: str | None, last: str | None, email: str | None) -> str:
        return f"{first or ''} {last or ''}".strip() or email or ''
