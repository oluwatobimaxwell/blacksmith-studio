"""`DeveloperSignInCollectedSerializer` — where a CLI's sign-in stands, with its key once approved."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.serializers.developer.developer_workspace import DeveloperWorkspaceSerializer

__all__ = ['DeveloperSignInCollectedSerializer']


class DeveloperSignInCollectedSerializer(serializers.Serializer):
    state = serializers.CharField(read_only=True, help_text='pending, approved, denied or expired.')
    key = serializers.CharField(source='shown', read_only=True, help_text='Only when approved, and only this once.')
    workspace = DeveloperWorkspaceSerializer(source='key.organization', read_only=True, allow_null=True)
