"""Where an environment deploys, in brief: its infrastructure by name, and how many of its servers are online."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['ServersSummarySerializer']


class ServersSummarySerializer(serializers.Serializer):
    infrastructure = serializers.CharField(read_only=True)
    #: Servers that have joined.
    total = serializers.IntegerField(read_only=True)
    online = serializers.IntegerField(read_only=True)
