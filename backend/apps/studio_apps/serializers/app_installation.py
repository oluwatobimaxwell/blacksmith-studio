"""`AppInstallationSerializer` — an app installed in a workspace, as its Apps settings show it."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.studio_apps.models import AppInstallation, BuiltInApp
from apps.studio_apps.serializers.app_version_entry import AppVersionEntrySerializer
from apps.studio_apps.serializers.outside_app import OutsideAppSerializer
from apps.users.serializers._utils import user_display_name

__all__ = ['AppInstallationSerializer']


class AppInstallationSerializer(serializers.ModelSerializer):
    app = serializers.CharField(source='app.key', read_only=True)
    app_id = serializers.UUIDField(source='app.id', read_only=True)
    built_in = serializers.SerializerMethodField()
    projects = serializers.SerializerMethodField()
    #: The version it runs, for an app someone else made.
    outside = OutsideAppSerializer(source='version', read_only=True, allow_null=True)
    added_at = serializers.DateTimeField(source='created_at', read_only=True)
    added_by = serializers.SerializerMethodField()
    #: The scopes the workspace approved for it.
    granted = serializers.ListField(child=serializers.CharField(), read_only=True)
    #: Every version uploaded of an app someone else made, newest first; none for a built-in.
    versions = serializers.SerializerMethodField()
    is_own = serializers.SerializerMethodField()

    class Meta:
        model = AppInstallation
        fields = [
            'id',
            'app',
            'app_id',
            'built_in',
            'status',
            'project_selection',
            'projects',
            'granted',
            'outside',
            'added_at',
            'added_by',
            'versions',
            'is_own',
        ]
        read_only_fields = fields

    @extend_schema_field(serializers.ChoiceField(choices=BuiltInApp.choices, allow_null=True))
    def get_built_in(self, obj: AppInstallation) -> str | None:
        """Which built-in app it is; none for an app someone else made."""
        return obj.app.key if obj.app.is_built_in else None

    def get_added_by(self, obj: AppInstallation) -> str:
        """Who added it, by name; '' for a built-in, or once they are gone."""
        return user_display_name(obj.added_by) if obj.added_by else ''

    @extend_schema_field(AppVersionEntrySerializer(many=True))
    def get_versions(self, obj: AppInstallation) -> list[dict]:
        return AppVersionEntrySerializer(obj.app.versions.all(), many=True).data if not obj.app.is_built_in else []

    def get_is_own(self, obj: AppInstallation) -> bool:
        """The workspace's own app, whose code Studio keeps: one its chats can work on."""
        return obj.app.is_own_of(obj.organization_id)

    def get_projects(self, obj: AppInstallation) -> list[str]:
        """The projects it is on for, when it is on for selected ones."""
        return [str(link.project_id) for link in obj.project_links.all()]
