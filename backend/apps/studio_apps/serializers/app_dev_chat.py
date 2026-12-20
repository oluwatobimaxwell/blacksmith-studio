"""`AppDevChatSerializer` — the code chat whose sandbox ran a dev install last, for its tab to link its owner to: chats are
personal, so it is a link only for them."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppDevChatSerializer']


class AppDevChatSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    project = serializers.UUIDField(source='project_id')
    is_yours = serializers.BooleanField()
