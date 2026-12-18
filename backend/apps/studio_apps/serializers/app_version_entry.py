"""`AppVersionEntrySerializer` — one uploaded version of an outside app, in its page's list of versions."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.models import AppVersion
from apps.users.serializers._utils import user_display_name

__all__ = ['AppVersionEntrySerializer']


class AppVersionEntrySerializer(serializers.ModelSerializer):
    uploaded_at = serializers.DateTimeField(source='created_at', read_only=True)
    uploaded_by = serializers.SerializerMethodField()

    class Meta:
        model = AppVersion
        fields = ['version', 'uploaded_at', 'uploaded_by']
        read_only_fields = fields

    def get_uploaded_by(self, obj: AppVersion) -> str:
        """Who uploaded it, by name; '' once they are gone."""
        return user_display_name(obj.uploaded_by) if obj.uploaded_by else ''
