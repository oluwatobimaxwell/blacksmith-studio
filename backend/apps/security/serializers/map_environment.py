"""One deployed environment on the project map, with the services it runs."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['MapEnvironmentSerializer']


class MapEnvironmentSerializer(serializers.Serializer):
    name = serializers.CharField()
    kind = serializers.CharField()
    services = serializers.ListField(child=serializers.CharField())
