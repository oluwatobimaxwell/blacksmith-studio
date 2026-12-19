"""`ProjectAppSerializer` — an outside app on for a project, as the studio adds its tab."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.models import AppInstallation
from apps.studio_apps.serializers.outside_app import OutsideAppSerializer

__all__ = ['ProjectAppSerializer']


class ProjectAppSerializer(serializers.ModelSerializer):
    app = serializers.CharField(source='app.key', read_only=True)
    outside = OutsideAppSerializer(source='version', read_only=True)

    class Meta:
        model = AppInstallation
        fields = ['id', 'app', 'outside']
        read_only_fields = fields
