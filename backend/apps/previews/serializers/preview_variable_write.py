from __future__ import annotations

from rest_framework import serializers

from apps.previews.enums import VariableTarget

__all__ = ['PreviewVariableWriteSerializer']


class PreviewVariableWriteSerializer(serializers.Serializer):
    target = serializers.ChoiceField(choices=VariableTarget.for_previews())
    key = serializers.CharField(max_length=128)
    value = serializers.CharField(allow_blank=True, trim_whitespace=False)
    is_secret = serializers.BooleanField(default=False)
