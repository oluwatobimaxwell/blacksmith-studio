"""A Compose service that receives web traffic, and the port it listens on in its container: none for the one its
Compose file says, read at each deploy."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['WebServiceSerializer']


class WebServiceSerializer(serializers.Serializer):
    service = serializers.CharField(max_length=63)
    port = serializers.IntegerField(min_value=1, max_value=65535, allow_null=True, required=False, default=None)
