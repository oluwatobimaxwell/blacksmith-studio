"""`AppDevelopmentSerializer` — a dev install's developer, whether `blacksmith-apps dev` is running for it, whether a code
chat's sandbox ran it last, and, for that chat's owner only, which chat."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.serializers.app_dev_chat import AppDevChatSerializer

__all__ = ['AppDevelopmentSerializer']


class AppDevelopmentSerializer(serializers.Serializer):
    developer = serializers.CharField()
    is_running = serializers.BooleanField()
    in_chat = serializers.BooleanField()
    chat = AppDevChatSerializer(allow_null=True)
    #: The workspace's own app this is a dev install of, for its developer when they may change its code: added to a
    #: chat, it runs there. Null for anyone else.
    source_app = serializers.UUIDField(allow_null=True)
