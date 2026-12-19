"""`AppSourceSerializer`: one saved archive of an app's source, as its workspace's admins see its history."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.models import AppSource
from apps.users.serializers._utils import user_display_name

__all__ = ['AppSourceSerializer']


class AppSourceSerializer(serializers.ModelSerializer):
    saved_by = serializers.SerializerMethodField()
    #: The versions published from it, which keep it for good.
    versions = serializers.SlugRelatedField(slug_field='version', many=True, read_only=True)

    class Meta:
        model = AppSource
        fields = ['id', 'created_at', 'size', 'saved_by', 'restored_from', 'versions']
        read_only_fields = fields

    def get_saved_by(self, source: AppSource) -> str | None:
        return user_display_name(source.saved_by) if source.saved_by else None
