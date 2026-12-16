"""One top folder of the project map: the repository's root files when its path is empty."""

from __future__ import annotations

from rest_framework import serializers

from apps.security.serializers.map_spot import MapSpotSerializer

__all__ = ['MapAreaSerializer']


class MapAreaSerializer(serializers.Serializer):
    path = serializers.CharField(allow_blank=True)
    files = serializers.IntegerField()
    spots = MapSpotSerializer(many=True)
