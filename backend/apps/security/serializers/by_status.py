"""How many findings there are in each status, for the page's tabs."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['ByStatusSerializer']


class ByStatusSerializer(serializers.Serializer):
    open = serializers.IntegerField()
    muted = serializers.IntegerField()
    fixed = serializers.IntegerField()
