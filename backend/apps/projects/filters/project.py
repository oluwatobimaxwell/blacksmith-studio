from __future__ import annotations

import django_filters

from apps.projects.models import Project, ProjectStatus


class ProjectFilter(django_filters.FilterSet):
    status = django_filters.ChoiceFilter(choices=ProjectStatus.choices, label='Filter by project status.')
    organization = django_filters.UUIDFilter(field_name='organization_id', label="Only one workspace's projects.")

    class Meta:
        model = Project
        fields = ['status', 'organization']
