"""A Compose variable to add to a deploy target: the preview's own fields but its target, and whether every
environment shares it."""

from __future__ import annotations

from rest_framework import serializers

from apps.previews.serializers import PreviewVariableWriteSerializer

__all__ = ['TargetVariableWriteSerializer']


class TargetVariableWriteSerializer(PreviewVariableWriteSerializer):
    target = None
    #: Every environment of the project reads it; otherwise everything this one deploys.
    shared = serializers.BooleanField(default=False)
