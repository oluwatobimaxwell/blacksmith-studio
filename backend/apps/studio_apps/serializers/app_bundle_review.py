"""`AppBundleReviewSerializer` — a bundle as the admin reviews it before adding: what it is, what it adds, what it asks
to reach, and how the workspace has it now."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.studio_apps.serializers.app_group import AppGroupSerializer
from apps.studio_apps.serializers.app_item import AppItemSerializer
from apps.studio_apps.serializers.installed_app import InstalledAppSerializer
from apps.studio_apps.serializers.reviewed_permission import ReviewedPermissionSerializer

__all__ = ['AppBundleReviewSerializer']


class AppBundleReviewSerializer(serializers.Serializer):
    id = serializers.CharField(source='manifest.id')
    name = serializers.CharField(source='manifest.name')
    version = serializers.CharField(source='manifest.version')
    author = serializers.CharField(source='manifest.profile.author_name')
    category = serializers.CharField(source='manifest.profile.category')
    release_notes = serializers.CharField(source='manifest.profile.release_notes')
    group = AppGroupSerializer(source='manifest.group')
    shows_in = serializers.ListField(child=serializers.CharField(), source='manifest.shows_in')
    tools = AppItemSerializer(source='manifest.tools', many=True)
    skills = AppItemSerializer(source='manifest.skills', many=True)
    connect = serializers.ListField(child=serializers.CharField(), source='manifest.connect')
    calls = serializers.ListField(child=serializers.CharField(), source='manifest.calls')
    permissions = serializers.SerializerMethodField()
    installed = InstalledAppSerializer(allow_null=True)

    @extend_schema_field(ReviewedPermissionSerializer(many=True))
    def get_permissions(self, obj) -> list[dict]:
        return ReviewedPermissionSerializer(obj.manifest.permissions, many=True, context={'review': obj}).data
