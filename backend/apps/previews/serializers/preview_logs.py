from __future__ import annotations

from rest_framework import serializers

from apps.previews.serializers.preview_log_line import PreviewLogLineSerializer

__all__ = ['PreviewLogsSerializer']


class PreviewLogsSerializer(serializers.Serializer):
    service = serializers.CharField()
    lines = PreviewLogLineSerializer(many=True)
