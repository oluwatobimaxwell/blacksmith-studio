from __future__ import annotations

from rest_framework import serializers

__all__ = ['PreviewVariableUpdateSerializer']


class PreviewVariableUpdateSerializer(serializers.Serializer):
    """Leave `value` out to keep it, which is how a sensitive one is
    marked plain or sensitive again without being typed."""

    value = serializers.CharField(required=False, allow_blank=True, trim_whitespace=False)
    is_secret = serializers.BooleanField(required=False)
