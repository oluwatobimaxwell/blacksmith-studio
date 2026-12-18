"""`AppTokenSerializer` — a token for an app to call Studio's API with, and when it stops being good."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppTokenSerializer']


class AppTokenSerializer(serializers.Serializer):
    token = serializers.CharField()
    expires_at = serializers.DateTimeField()
