from __future__ import annotations

from rest_framework import serializers

__all__ = ['PreviewSettingsSerializer']


class PreviewSettingsSerializer(serializers.Serializer):
    auto_deploy = serializers.BooleanField()
