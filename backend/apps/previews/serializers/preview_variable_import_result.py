from __future__ import annotations

from rest_framework import serializers

__all__ = ['PreviewVariableImportResultSerializer']


class PreviewVariableImportResultSerializer(serializers.Serializer):
    created = serializers.IntegerField()
    updated = serializers.IntegerField()
    skipped = serializers.ListField(child=serializers.CharField())
