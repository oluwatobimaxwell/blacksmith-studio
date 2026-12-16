"""How many open findings there are at each severity."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['OpenBySeveritySerializer']


class OpenBySeveritySerializer(serializers.Serializer):
    critical = serializers.IntegerField()
    high = serializers.IntegerField()
    medium = serializers.IntegerField()
    low = serializers.IntegerField()
