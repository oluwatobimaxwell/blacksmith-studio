"""`DeveloperMeSerializer` — who the CLI's key is for, and where."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.serializers.developer.developer_workspace import DeveloperWorkspaceSerializer
from apps.users.serializers._utils import user_display_name

__all__ = ['DeveloperMeSerializer']


class DeveloperMeSerializer(serializers.Serializer):
    person = serializers.SerializerMethodField()
    workspace = DeveloperWorkspaceSerializer(source='organization', read_only=True)
    key = serializers.CharField(source='name', read_only=True, help_text="The key's name: the computer it was made on.")

    def get_person(self, key) -> str:
        return user_display_name(key.user)
