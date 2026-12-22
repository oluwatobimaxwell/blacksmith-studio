from __future__ import annotations

from rest_framework import serializers


class ThroughputPointSerializer(serializers.Serializer):
    bucket = serializers.DateField()
    tasks_started = serializers.IntegerField()
    tasks_shipped = serializers.IntegerField()
    prs_merged = serializers.IntegerField()
