"""What the Projects page narrows its list by: active or archived, and a name to search for."""

from __future__ import annotations

import django_filters
from django.db.models import QuerySet

from apps.projects.models import Project, ProjectStatus


class WorkProjectFilter(django_filters.FilterSet):
    status = django_filters.ChoiceFilter(choices=ProjectStatus.choices)
    search = django_filters.CharFilter(method='filter_search')

    class Meta:
        model = Project
        fields = ['status', 'search']

    def filter_search(self, queryset: QuerySet, _name: str, value: str) -> QuerySet:
        term = value.strip()
        return queryset.filter(name__icontains=term) if term else queryset
