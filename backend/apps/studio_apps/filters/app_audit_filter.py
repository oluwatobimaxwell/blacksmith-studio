"""`AppAuditFilter`: what an app's audit log narrows to: one kind of entry, or how it went."""

from __future__ import annotations

import django_filters

from apps.studio_apps.models import AppAuditAction, AppAuditEntry, AppAuditOutcome

__all__ = ['AppAuditFilter']


class AppAuditFilter(django_filters.FilterSet):
    action = django_filters.ChoiceFilter(choices=AppAuditAction.choices)
    changes_only = django_filters.BooleanFilter(method='filter_changes_only')
    outcome = django_filters.ChoiceFilter(choices=AppAuditOutcome.choices)

    def filter_changes_only(self, queryset, _name, value):
        if not value:
            return queryset
        calls = (AppAuditAction.API_CALL, AppAuditAction.TOOL_CALL, AppAuditAction.AI_CALL)
        return queryset.exclude(action__in=calls)

    class Meta:
        model = AppAuditEntry
        fields = ['action', 'changes_only', 'outcome']
