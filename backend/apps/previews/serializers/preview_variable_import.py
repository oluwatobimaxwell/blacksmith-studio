from __future__ import annotations

from rest_framework import serializers

from apps.previews.enums import VariableTarget

__all__ = ['PreviewVariableImportSerializer']


class PreviewVariableImportSerializer(serializers.Serializer):
    target = serializers.ChoiceField(choices=VariableTarget.for_previews())
    text = serializers.CharField(trim_whitespace=False)
    is_secret = serializers.BooleanField(default=False)
