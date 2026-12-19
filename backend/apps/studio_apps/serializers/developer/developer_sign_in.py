"""`DeveloperSignInSerializer` — a waiting sign-in, as the person approving it sees it."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.studio_apps.models import DeveloperSignIn
from apps.studio_apps.serializers.developer.developer_workspace import DeveloperWorkspaceSerializer
from apps.studio_apps.services.developer_workspaces import DeveloperWorkspaces

__all__ = ['DeveloperSignInSerializer']


class DeveloperSignInSerializer(serializers.ModelSerializer):
    code = serializers.CharField(source='shown_code', read_only=True)
    #: Where the person may approve it: the workspaces they manage apps in.
    workspaces = serializers.SerializerMethodField()

    class Meta:
        model = DeveloperSignIn
        fields = ['code', 'name', 'expires_at', 'workspaces']
        read_only_fields = fields

    @extend_schema_field(DeveloperWorkspaceSerializer(many=True))
    def get_workspaces(self, sign_in) -> list[dict]:
        user = self.context['request'].user
        return DeveloperWorkspaceSerializer(DeveloperWorkspaces(user).all(), many=True).data
