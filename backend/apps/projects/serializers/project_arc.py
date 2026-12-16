"""Read-only serializer for `ProjectArc` — the EM's evolving
long-view narrative attached to a project."""

from rest_framework import serializers

from apps.projects.models import ProjectArc


class ProjectArcSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectArc
        fields = ['id', 'narrative', 'version', 'created_at']
        read_only_fields = fields
