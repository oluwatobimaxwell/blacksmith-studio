"""`AppBuildStartSerializer`: a new app to build, the project to build it in, and what it should do."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppBuildStartSerializer']


class AppBuildStartSerializer(serializers.Serializer):
    name = serializers.CharField()
    #: Its manifest id, fixed once made.
    key = serializers.CharField()
    project = serializers.UUIDField()
    #: What it should do: the build chat's first message.
    brief = serializers.CharField(max_length=16000, allow_blank=True, default='')
