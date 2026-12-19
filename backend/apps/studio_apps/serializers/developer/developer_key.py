"""`DeveloperKeySerializer` — one of the person's CLI keys."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.models import DeveloperKey
from apps.studio_apps.serializers.developer.developer_workspace import DeveloperWorkspaceSerializer

__all__ = ['DeveloperKeySerializer']


class DeveloperKeySerializer(serializers.ModelSerializer):
    workspace = DeveloperWorkspaceSerializer(source='organization', read_only=True)

    class Meta:
        model = DeveloperKey
        fields = ['id', 'name', 'workspace', 'created_at', 'last_used_at']
        read_only_fields = fields
