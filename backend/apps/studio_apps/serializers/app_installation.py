"""`AppInstallationSerializer` — an app installed in a workspace, as its Apps settings show it."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.models import AppInstallation

__all__ = ['AppInstallationSerializer']


class AppInstallationSerializer(serializers.ModelSerializer):
    app = serializers.CharField(source='app.key', read_only=True)
    is_built_in = serializers.BooleanField(source='app.is_built_in', read_only=True)
    projects = serializers.SerializerMethodField()

    class Meta:
        model = AppInstallation
        fields = ['id', 'app', 'is_built_in', 'status', 'project_selection', 'projects']
        read_only_fields = fields

    def get_projects(self, obj: AppInstallation) -> list[str]:
        """The projects it is on for, when it is on for selected ones."""
        return [str(link.project_id) for link in obj.project_links.all()]
