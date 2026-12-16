"""A service of an environment that keeps data, and the server it runs on across an infrastructure's servers."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['ServicePlacementSerializer']


class ServicePlacementSerializer(serializers.Serializer):
    """`machine` the server it runs on; `moving_to` the one it is being moved to, while its data is copied; `error` why
    the last move failed; `problem` why it has to stay on the main server, empty when it can move."""

    service = serializers.CharField()
    machine = serializers.UUIDField(allow_null=True)
    moving_to = serializers.UUIDField(allow_null=True)
    error = serializers.CharField(allow_blank=True)
    problem = serializers.CharField(allow_blank=True)
