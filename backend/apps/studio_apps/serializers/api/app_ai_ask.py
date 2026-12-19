"""`AppAiAskSerializer`: an app's model call: what the model is told, the conversation so far, and how long an answer
may be."""

from __future__ import annotations

from rest_framework import serializers

from apps.studio_apps.serializers.api.app_ai_message import AppAiMessageSerializer

__all__ = ['AppAiAskSerializer']


class AppAiAskSerializer(serializers.Serializer):
    system = serializers.CharField(max_length=20_000, required=False, allow_blank=True, default='')
    messages = AppAiMessageSerializer(many=True, min_length=1, max_length=50)
    max_tokens = serializers.IntegerField(min_value=1, max_value=4096, default=1024)

    def validate_messages(self, messages: list[dict[str, str]]) -> list[dict[str, str]]:
        roles = [message['role'] for message in messages]
        if roles[0] != 'user' or roles[-1] != 'user' or any(a == b for a, b in zip(roles, roles[1:])):
            raise serializers.ValidationError(
                'Messages take turns, the person then the model, starting and ending with the person.'
            )
        return messages
