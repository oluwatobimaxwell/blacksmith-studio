"""`AppBuildMadeInSerializer`: the project an app being built was started in."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppBuildMadeInSerializer']


class AppBuildMadeInSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    name = serializers.CharField()
