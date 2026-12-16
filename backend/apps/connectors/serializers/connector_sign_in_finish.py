"""What the service hands back when a sign-in is done."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['ConnectorSignInFinishSerializer']


class ConnectorSignInFinishSerializer(serializers.Serializer):
    state = serializers.CharField(max_length=200)
    code = serializers.CharField(max_length=2000)
