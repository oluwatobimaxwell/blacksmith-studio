"""`AppAiMessageSerializer`: one message of an app's model call, from the person or from the model."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppAiMessageSerializer']


class AppAiMessageSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=['user', 'assistant'])
    content = serializers.CharField(max_length=50_000, trim_whitespace=False)
