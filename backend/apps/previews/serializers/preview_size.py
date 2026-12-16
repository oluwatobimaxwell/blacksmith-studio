from __future__ import annotations

from rest_framework import serializers

__all__ = ['PreviewSizeSerializer']


class PreviewSizeSerializer(serializers.Serializer):
    """What the workspace's plan gives this preview."""

    name = serializers.CharField()
    cpus = serializers.FloatField()
    memory_mb = serializers.IntegerField()
    database_mb = serializers.IntegerField()
    redis_mb = serializers.IntegerField(help_text='0 when the preview has no Redis.')
    idle_minutes = serializers.IntegerField()
