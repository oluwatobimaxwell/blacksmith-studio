"""A scan as the Security page shows it."""

from __future__ import annotations

from rest_framework import serializers

from apps.security.models import SecurityScan
from apps.security.serializers.project_map import ProjectMapSerializer

__all__ = ['SecurityScanSerializer']


class SecurityScanSerializer(serializers.ModelSerializer):
    project_map = ProjectMapSerializer(read_only=True)

    class Meta:
        model = SecurityScan
        fields = ['id', 'trigger', 'status', 'commit_sha', 'tool_versions', 'counts', 'project_map', 'message', 'started_at', 'ended_at', 'created_at']
        read_only_fields = fields
