"""A file worth marking on the project map."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['MapSpotSerializer']


class MapSpotSerializer(serializers.Serializer):
    path = serializers.CharField()
    kind = serializers.ChoiceField(choices=['packages', 'config'])
