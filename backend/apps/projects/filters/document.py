from __future__ import annotations

import django_filters

from apps.projects.models import ProjectDocument


class ProjectDocumentFilter(django_filters.FilterSet):
    session_id = django_filters.UUIDFilter(
        field_name='sessions', label="Only the documents this studio chat's teammate wrote or changed."
    )

    class Meta:
        model = ProjectDocument
        fields = ['session_id']
