"""`DeveloperWorkspaceSerializer` — a workspace, as the apps CLI and its sign-in name it."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['DeveloperWorkspaceSerializer']


class DeveloperWorkspaceSerializer(serializers.Serializer):
    id = serializers.UUIDField(read_only=True)
    name = serializers.CharField(read_only=True)
