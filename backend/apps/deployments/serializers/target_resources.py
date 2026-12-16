"""A service's CPU and memory, limited and reserved, on a deploy target."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['TargetResourcesSerializer']


class TargetResourcesSerializer(serializers.Serializer):
    cpus = serializers.FloatField(required=False)
    memory_mb = serializers.IntegerField(required=False)
    cpus_reserved = serializers.FloatField(required=False)
    memory_mb_reserved = serializers.IntegerField(required=False)
