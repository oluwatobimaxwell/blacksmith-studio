from __future__ import annotations

from rest_framework import serializers

__all__ = ['PreviewServiceSerializer']


class PreviewServiceSerializer(serializers.Serializer):
    name = serializers.CharField()
    label = serializers.CharField()
    kind = serializers.ChoiceField(choices=['web', 'api', 'database', 'cache', 'other'])
    role = serializers.CharField()
    image = serializers.CharField(allow_blank=True)
    state = serializers.CharField()
    health = serializers.CharField(allow_blank=True)
    started_at = serializers.CharField(allow_blank=True)
    restarts = serializers.IntegerField()
    cpus = serializers.FloatField()
    memory_mb = serializers.IntegerField()
    address = serializers.CharField(allow_blank=True)
    paths = serializers.ListField(child=serializers.CharField())
    env = serializers.ListField(child=serializers.CharField())
