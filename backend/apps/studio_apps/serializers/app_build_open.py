"""`AppBuildOpenSerializer`: the project a new code chat on an app opens in."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppBuildOpenSerializer']


class AppBuildOpenSerializer(serializers.Serializer):
    project = serializers.UUIDField()
