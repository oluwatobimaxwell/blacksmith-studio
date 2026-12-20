"""`AppDevelopmentSerializer` — a dev install's developer, whether `blacksmith-apps dev` is running for it, and the code
chat whose sandbox ran it last, if one did."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.serializers.app_dev_chat import AppDevChatSerializer

__all__ = ['AppDevelopmentSerializer']


class AppDevelopmentSerializer(serializers.Serializer):
    developer = serializers.CharField()
    is_running = serializers.BooleanField()
    chat = AppDevChatSerializer(allow_null=True)
