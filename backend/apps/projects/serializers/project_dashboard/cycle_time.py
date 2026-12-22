from __future__ import annotations

from rest_framework import serializers


class CycleTimeSerializer(serializers.Serializer):
    median_hours = serializers.FloatField(allow_null=True)
    p90_hours = serializers.FloatField(allow_null=True)
    sample_size = serializers.IntegerField()
