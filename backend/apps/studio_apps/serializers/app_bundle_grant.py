"""`AppBundleGrantSerializer` — the bundle the apps CLI is about to upload into the workspace."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppBundleGrantSerializer']


class AppBundleGrantSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=255)
    size = serializers.IntegerField(min_value=1)
