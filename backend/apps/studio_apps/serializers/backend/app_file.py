"""`AppFileSerializer` — one file an app's backend keeps."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.models import AppFile

__all__ = ['AppFileSerializer']


class AppFileSerializer(serializers.ModelSerializer):
    class Meta:
        model = AppFile
        fields = ['id', 'name', 'content_type', 'size', 'state', 'created_at']
        read_only_fields = fields
