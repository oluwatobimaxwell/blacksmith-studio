"""`AppDevChatSerializer` — the code chat whose sandbox ran a dev install last, for its tab to link its owner to. Chats
are personal: only the owner is sent it."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppDevChatSerializer']


class AppDevChatSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    project = serializers.UUIDField(source='project_id')
