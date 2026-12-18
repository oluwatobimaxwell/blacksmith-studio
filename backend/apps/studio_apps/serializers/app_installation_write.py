"""`AppInstallationWriteSerializer` — a change to an installed app: suspend or resume it, or choose its projects."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.models import InstallationStatus, ProjectSelection

__all__ = ['AppInstallationWriteSerializer']


class AppInstallationWriteSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=[InstallationStatus.ACTIVE, InstallationStatus.SUSPENDED], required=False)
    project_selection = serializers.ChoiceField(choices=ProjectSelection.choices, required=False)
    projects = serializers.ListField(child=serializers.UUIDField(), required=False, default=list)
