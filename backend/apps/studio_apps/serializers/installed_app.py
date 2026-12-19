"""`InstalledAppSerializer` — how the workspace has an app now, for the review of a new version."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.models import AppInstallation, ProjectSelection

__all__ = ['InstalledAppSerializer']


class InstalledAppSerializer(serializers.ModelSerializer):
    version = serializers.CharField(source='version.version', read_only=True)
    project_selection = serializers.ChoiceField(choices=ProjectSelection.choices, read_only=True)
    projects = serializers.SerializerMethodField()

    class Meta:
        model = AppInstallation
        fields = ['id', 'version', 'project_selection', 'projects']
        read_only_fields = fields

    def get_projects(self, obj: AppInstallation) -> list[str]:
        return [str(link.project_id) for link in obj.project_links.all()]
