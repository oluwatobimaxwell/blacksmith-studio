from __future__ import annotations

import django_filters
from django.db.models import Q, QuerySet

from apps.standups.models import DeveloperDailySummary


class DeveloperDailySummaryFilter(django_filters.FilterSet):
    """Server-side filtering for the admin daily-summary feed.

    Query params:

      - ``q``         — free-text across the three summary fields and
        the developer's email / first / last name.
      - ``developer`` — UUID of the developer (`user`); scopes the feed
        to one person.
      - ``level``     — exact `developer_level` snapshot (1–5).
      - ``since``     — ISO date; keep rows with ``summary_date >= since``.
    """

    q = django_filters.CharFilter(
        method='filter_q',
        label='Free-text search across the summary fields and the '
              "developer's name / email.",
    )
    developer = django_filters.CharFilter(
        field_name='user_id',
        label='Developer user id — scope the feed to one person.',
    )
    level = django_filters.NumberFilter(
        field_name='developer_level',
        label='Exact developer level snapshot (1–5).',
    )
    since = django_filters.DateFilter(
        field_name='summary_date', lookup_expr='gte',
        label='ISO date — keep rows on/after this summary date.',
    )

    class Meta:
        model = DeveloperDailySummary
        fields = ['q', 'developer', 'level', 'since']

    def filter_q(self, queryset: QuerySet, _name: str, value: str) -> QuerySet:
        term = value.strip()
        if not term:
            return queryset
        return queryset.filter(
            Q(shipped__icontains=term)
            | Q(blocked__icontains=term)
            | Q(next_up__icontains=term)
            | Q(user__email__icontains=term)
            | Q(user__first_name__icontains=term)
            | Q(user__last_name__icontains=term)
        )
