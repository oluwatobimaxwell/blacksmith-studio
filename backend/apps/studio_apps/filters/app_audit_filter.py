"""`AppAuditFilter`: what an app's audit log narrows to: one kind of entry, or how it went."""

from __future__ import annotations

import django_filters

from apps.studio_apps.models import AppAuditAction, AppAuditEntry, AppAuditOutcome

__all__ = ['AppAuditFilter']


class AppAuditFilter(django_filters.FilterSet):
    action = django_filters.ChoiceFilter(choices=AppAuditAction.choices)
    outcome = django_filters.ChoiceFilter(choices=AppAuditOutcome.choices)

    class Meta:
        model = AppAuditEntry
        fields = ['action', 'outcome']
