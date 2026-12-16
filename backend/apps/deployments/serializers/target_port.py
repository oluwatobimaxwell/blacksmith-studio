"""A port a service opens on the server, and the one inside its container it leads to."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['TargetPortSerializer']


class TargetPortSerializer(serializers.Serializer):
    #: On the server.
    published = serializers.IntegerField(min_value=1, max_value=65535)
    #: Inside the container.
    target = serializers.IntegerField(min_value=1, max_value=65535)
