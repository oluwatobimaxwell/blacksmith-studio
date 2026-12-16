from __future__ import annotations

import django_filters

from apps.sprints.models import Sprint, SprintStatus


class SprintFilter(django_filters.FilterSet):
    """Server-side filtering — the FE passes `?status=planned` /
    `?status=active` / `?status=completed` / `?status=archived` per
    section. No client-side bucketing on the sprint list page."""
    status = django_filters.ChoiceFilter(choices=SprintStatus.choices)
    project_id = django_filters.CharFilter(field_name='project_id')

    class Meta:
        model = Sprint
        fields = ['status', 'project_id']
