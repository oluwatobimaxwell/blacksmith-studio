from __future__ import annotations

from rest_framework import serializers

__all__ = ['PreviewManagedVariableSerializer']


class PreviewManagedVariableSerializer(serializers.Serializer):
    """A variable the preview sets itself. No value for a secret one, or
    for any before the first deploy."""

    target = serializers.CharField()
    key = serializers.CharField()
    value = serializers.CharField(allow_null=True)
    is_secret = serializers.BooleanField()
