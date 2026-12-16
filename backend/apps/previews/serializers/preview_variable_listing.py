from __future__ import annotations

from rest_framework import serializers

from apps.previews.serializers.preview_managed_variable import PreviewManagedVariableSerializer
from apps.previews.serializers.preview_variable import PreviewVariableSerializer

__all__ = ['PreviewVariableListingSerializer']


class PreviewVariableListingSerializer(serializers.Serializer):
    variables = PreviewVariableSerializer(many=True)
    managed = PreviewManagedVariableSerializer(many=True)
    needs_redeploy = serializers.BooleanField()
