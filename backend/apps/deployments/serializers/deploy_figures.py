"""How a set of environments delivered over a window, as `DeployMetrics` works it out."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['DeployFiguresSerializer']


class DeployFiguresSerializer(serializers.Serializer):
    deploys = serializers.IntegerField()
    per_week = serializers.FloatField()
    finished = serializers.IntegerField()
    failed = serializers.IntegerField()
    failure_rate = serializers.IntegerField(allow_null=True)
    go_live_median_seconds = serializers.IntegerField(allow_null=True)
    go_live_p90_seconds = serializers.IntegerField(allow_null=True)
    restore_median_seconds = serializers.IntegerField(allow_null=True)
    restores = serializers.IntegerField()
    is_down = serializers.BooleanField()
