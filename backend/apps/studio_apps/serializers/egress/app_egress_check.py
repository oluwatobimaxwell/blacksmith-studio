"""`AppEgressCheckSerializer` — what the apps' egress proxy asks Studio about a backend."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppEgressCheckSerializer']


class AppEgressCheckSerializer(serializers.Serializer):
    """The backend's id, with its secret to sign it in, or with the host it asks to reach."""

    backend = serializers.CharField(max_length=64)
    secret = serializers.CharField(max_length=128, required=False)
    host = serializers.CharField(max_length=253, required=False)

    def validate(self, attrs: dict) -> dict:
        if ('secret' in attrs) == ('host' in attrs):
            raise serializers.ValidationError('Ask with a secret or with a host.')
        return attrs
