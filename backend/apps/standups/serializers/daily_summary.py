"""Read serializer for the developer daily-summary feed.

Nests the developer and project inline so the admin feed card renders
without an N+1, mirroring the shape the old org-project standup feed
exposed — the front-end feed component reads the two the same way.
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.standups.models import DeveloperDailySummary


class _DeveloperSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    email = serializers.EmailField()
    first_name = serializers.CharField()
    last_name = serializers.CharField()
    avatar_url = serializers.CharField(allow_blank=True)


class _ProjectSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    name = serializers.CharField()
    code = serializers.CharField()


class DeveloperDailySummarySerializer(serializers.ModelSerializer):
    developer = serializers.SerializerMethodField()
    project = serializers.SerializerMethodField()

    class Meta:
        model = DeveloperDailySummary
        fields = [
            'id',
            'summary_date',
            'shipped',
            'blocked',
            'next_up',
            'developer_level',
            'source_stats',
            'generated_by_agent',
            'created_at',
            'developer',
            'project',
        ]
        read_only_fields = fields

    @extend_schema_field(_DeveloperSerializer)
    def get_developer(self, obj: DeveloperDailySummary) -> dict:
        user = obj.user
        return _DeveloperSerializer({
            'id': user.pk,
            'email': user.email,
            'first_name': user.first_name or '',
            'last_name': user.last_name or '',
            'avatar_url': user.avatar_url,
        }).data

    @extend_schema_field(_ProjectSerializer)
    def get_project(self, obj: DeveloperDailySummary) -> dict:
        project = obj.project
        return _ProjectSerializer({
            'id': project.id,
            'name': project.name,
            'code': project.code or '',
        }).data
