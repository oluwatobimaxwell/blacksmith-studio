"""`AppAiAnswerSerializer`: Studio's AI gateway's answer to an app's model call."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['AppAiAnswerSerializer']


class AppAiAnswerSerializer(serializers.Serializer):
    text = serializers.CharField()
    stop_reason = serializers.CharField()
    input_tokens = serializers.IntegerField()
    output_tokens = serializers.IntegerField()
