"""An environment's variables: the project's shared ones, its kind's on its target, its own, and whether they changed
since it went live."""

from __future__ import annotations

from rest_framework import serializers

from apps.previews.serializers import PreviewVariableSerializer

__all__ = ['EnvironmentVariableListingSerializer']


class EnvironmentVariableListingSerializer(serializers.Serializer):
    shared = PreviewVariableSerializer(many=True)
    target = PreviewVariableSerializer(many=True)
    own = PreviewVariableSerializer(many=True)
    needs_redeploy = serializers.BooleanField()
