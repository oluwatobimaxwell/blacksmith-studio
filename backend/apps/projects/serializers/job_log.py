"""A console on the wire."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['JobLogSerializer']


class JobLogSerializer(serializers.Serializer):
    """Not a `ModelSerializer`: there is no model. The lines live in
    Redis with a TTL, because they matter while they scroll and not
    afterwards — what happened and why is on `Build` already."""

    state = serializers.CharField()
    reason = serializers.CharField(allow_blank=True)
    lines = serializers.ListField(child=serializers.CharField())
