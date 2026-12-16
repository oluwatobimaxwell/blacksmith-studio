"""An environment's variables in Infrastructures: those every environment shares, and its own."""

from __future__ import annotations

from rest_framework import serializers

from apps.previews.serializers import PreviewVariableSerializer

__all__ = ['TargetVariableListingSerializer']


class TargetVariableListingSerializer(serializers.Serializer):
    shared = PreviewVariableSerializer(many=True)
    own = PreviewVariableSerializer(many=True)
