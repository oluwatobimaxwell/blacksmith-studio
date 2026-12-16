"""An infrastructure to make, empty: its name, and the project it is the own of, or none to share it."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['InfrastructureCreateSerializer']


class InfrastructureCreateSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=80)
    project = serializers.UUIDField(required=False, allow_null=True)
