from __future__ import annotations

from rest_framework import serializers

__all__ = ['PreviewLogLineSerializer']


class PreviewLogLineSerializer(serializers.Serializer):
    at = serializers.CharField(allow_blank=True)
    text = serializers.CharField(allow_blank=True)
