"""What removing an environment does to the servers it deploys to."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['RemovalPlanSerializer']


class RemovalPlanSerializer(serializers.Serializer):
    servers = serializers.ListField(child=serializers.CharField(), read_only=True)
    removes_servers = serializers.BooleanField(read_only=True)
