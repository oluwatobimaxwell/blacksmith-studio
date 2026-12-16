"""The server to move a service of an environment to, with its data."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['ServicePlacementWriteSerializer']


class ServicePlacementWriteSerializer(serializers.Serializer):
    machine = serializers.UUIDField()
