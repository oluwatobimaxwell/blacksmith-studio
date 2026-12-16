"""A Compose variable to add: the preview's own fields but its target, and whether every environment shares it."""

from __future__ import annotations

from rest_framework import serializers

from apps.previews.serializers import PreviewVariableWriteSerializer

__all__ = ['EnvironmentVariableWriteSerializer']


class EnvironmentVariableWriteSerializer(PreviewVariableWriteSerializer):
    target = None
    #: Every environment of the project reads it; otherwise this environment alone.
    shared = serializers.BooleanField(default=False)
