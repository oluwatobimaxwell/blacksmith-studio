"""`AppDevelopmentSerializer` — a dev install's developer, and whether `blacksmith-apps dev` is running for it."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppDevelopmentSerializer']


class AppDevelopmentSerializer(serializers.Serializer):
    developer = serializers.CharField()
    is_running = serializers.BooleanField()
