"""The places in a repository a scan walked, and the environments it is deployed to."""

from __future__ import annotations

from rest_framework import serializers

from apps.security.serializers.map_area import MapAreaSerializer
from apps.security.serializers.map_environment import MapEnvironmentSerializer

__all__ = ['ProjectMapSerializer']


class ProjectMapSerializer(serializers.Serializer):
    files = serializers.IntegerField(default=0)
    areas = MapAreaSerializer(many=True, default=list)
    more_areas = serializers.IntegerField(default=0)
    environments = MapEnvironmentSerializer(many=True, default=list)
