"""`ChatCodebaseSerializer` — one codebase a code chat's Code tab can show, and whether the chat works on it yet."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.models.enums.codebase_kind import CodebaseKind

__all__ = ['ChatCodebaseSerializer']


class ChatCodebaseSerializer(serializers.Serializer):
    #: The app's id; null for the repository.
    id = serializers.UUIDField(allow_null=True)
    #: The app's manifest id; '' for the repository.
    key = serializers.CharField(allow_blank=True)
    kind = serializers.ChoiceField(choices=CodebaseKind.choices)
    name = serializers.CharField()
    #: False for an app the chat could work on: picking it adds it.
    on_chat = serializers.BooleanField()
    #: The app's icon as Studio keeps it; '' for the repository and an app with none.
    logo_url = serializers.CharField(allow_blank=True)
