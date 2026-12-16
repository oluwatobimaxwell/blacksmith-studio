from __future__ import annotations

from rest_framework import serializers


class CheckRequestAnswerInputSerializer(serializers.Serializer):
    """Body for POST /api/ai/check-requests/<id>/answer/."""

    finding = serializers.CharField(max_length=4000)
    url = serializers.URLField(max_length=2000)
