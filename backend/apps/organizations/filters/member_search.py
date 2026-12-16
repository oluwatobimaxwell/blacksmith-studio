"""What the Members page narrows its list by: a name or an email to look for."""

from __future__ import annotations

import django_filters
from django.db.models import Q, QuerySet

from apps.organizations.models import Enrollment


class MemberSearchFilter(django_filters.FilterSet):
    search = django_filters.CharFilter(method='filter_search')

    class Meta:
        model = Enrollment
        fields = ['search']

    def filter_search(self, queryset: QuerySet, _name: str, value: str) -> QuerySet:
        term = value.strip()
        if not term:
            return queryset
        return queryset.filter(
            Q(user__first_name__icontains=term)
            | Q(user__last_name__icontains=term)
            | Q(user__email__icontains=term)
            | Q(invited_email__icontains=term)
        )
