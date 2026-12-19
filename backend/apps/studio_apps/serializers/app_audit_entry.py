"""`AppAuditEntrySerializer`: one entry of an app's audit log, as its workspace's admins see and export it."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.models import AppAuditEntry
from apps.users.serializers._utils import user_display_name

__all__ = ['AppAuditEntrySerializer']


class AppAuditEntrySerializer(serializers.ModelSerializer):
    version = serializers.CharField(source='app_version.version', default=None, allow_null=True, read_only=True)
    user = serializers.SerializerMethodField()
    project = serializers.CharField(source='project.name', default=None, allow_null=True, read_only=True)

    class Meta:
        model = AppAuditEntry
        fields = ['id', 'created_at', 'action', 'outcome', 'target', 'details', 'version', 'user', 'project']
        read_only_fields = fields

    def get_user(self, entry: AppAuditEntry) -> str | None:
        return user_display_name(entry.user) if entry.user else None
