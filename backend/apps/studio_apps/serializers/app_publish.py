"""`AppPublishSerializer`: one press of Publish on an app built in Studio, and how it went."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.models import AppPublish
from apps.users.serializers._utils import user_display_name

__all__ = ['AppPublishSerializer']


class AppPublishSerializer(serializers.ModelSerializer):
    by = serializers.SerializerMethodField()

    class Meta:
        model = AppPublish
        fields = ['id', 'version', 'state', 'message', 'by', 'created_at', 'ended_at']
        read_only_fields = fields

    def get_by(self, publish: AppPublish) -> str | None:
        return user_display_name(publish.by) if publish.by else None
