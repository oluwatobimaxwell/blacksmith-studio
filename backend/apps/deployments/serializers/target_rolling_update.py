"""How a stack's services update on a deploy target: how many tasks at once, the wait between, and rolling back."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['TargetRollingUpdateSerializer']


class TargetRollingUpdateSerializer(serializers.Serializer):
    parallelism = serializers.IntegerField(required=False)
    delay_seconds = serializers.IntegerField(required=False)
    rollback = serializers.BooleanField(required=False)
