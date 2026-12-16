"""`OrgWorkspaceProjectSerializer` — the org admin's team-projects list
row.

`ProjectSerializer` plus one aggregate the admin dashboard needs:
`developer_count` (active members on the project). The project's `level`
already rides in the base serializer, so the dashboard's per-project
"level" reads straight off it.

`developer_count` is populated by an annotation on the view queryset, so
list serialization stays one query.
"""

from __future__ import annotations

from rest_framework import serializers

from apps.projects.serializers import ProjectSerializer


class OrgWorkspaceProjectSerializer(ProjectSerializer):
    developer_count = serializers.IntegerField(
        read_only=True,
        help_text='Number of active members on the project.',
    )

    class Meta(ProjectSerializer.Meta):
        fields = [*ProjectSerializer.Meta.fields, 'developer_count']
        read_only_fields = [
            *ProjectSerializer.Meta.read_only_fields, 'developer_count',
        ]
