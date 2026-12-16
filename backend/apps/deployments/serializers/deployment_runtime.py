"""A running deploy: its containers, and its log lines after the ones already read."""

from __future__ import annotations

from rest_framework import serializers

from apps.deployments.serializers.runtime_container import RuntimeContainerSerializer

__all__ = ['DeploymentRuntimeSerializer']


class DeploymentRuntimeSerializer(serializers.Serializer):
    containers = RuntimeContainerSerializer(many=True)
    #: Whether its server is connected now; while not, `containers` are as it last reported them, at `reported_at`.
    is_server_online = serializers.BooleanField()
    reported_at = serializers.DateTimeField(allow_null=True)
    lines = serializers.ListField(child=serializers.CharField(allow_blank=True))
    #: Ask for the lines after this one next.
    cursor = serializers.IntegerField()
    #: Lines after the one asked after that were let go before they were read: the reader fell too far behind.
    skipped = serializers.IntegerField()
