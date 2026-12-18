"""`AppInstallationSerializer` — an app installed in a workspace, as its Apps settings show it."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.studio_apps.models import AppInstallation, BuiltInApp
from apps.studio_apps.serializers.outside_app import OutsideAppSerializer

__all__ = ['AppInstallationSerializer']


class AppInstallationSerializer(serializers.ModelSerializer):
    app = serializers.CharField(source='app.key', read_only=True)
    built_in = serializers.SerializerMethodField()
    projects = serializers.SerializerMethodField()
    #: The version it runs, for an app someone else made.
    outside = OutsideAppSerializer(source='version', read_only=True, allow_null=True)

    class Meta:
        model = AppInstallation
        fields = ['id', 'app', 'built_in', 'status', 'project_selection', 'projects', 'outside']
        read_only_fields = fields

    @extend_schema_field(serializers.ChoiceField(choices=BuiltInApp.choices, allow_null=True))
    def get_built_in(self, obj: AppInstallation) -> str | None:
        """Which built-in app it is; none for an app someone else made."""
        return obj.app.key if obj.app.is_built_in else None

    def get_projects(self, obj: AppInstallation) -> list[str]:
        """The projects it is on for, when it is on for selected ones."""
        return [str(link.project_id) for link in obj.project_links.all()]
