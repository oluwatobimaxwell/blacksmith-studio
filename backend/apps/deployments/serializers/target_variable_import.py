"""`.env` text to add as Compose variables: shared, or a deploy target's own."""

from __future__ import annotations

from rest_framework import serializers

from apps.previews.serializers import PreviewVariableImportSerializer

__all__ = ['TargetVariableImportSerializer']


class TargetVariableImportSerializer(PreviewVariableImportSerializer):
    target = None
    shared = serializers.BooleanField(default=False)
