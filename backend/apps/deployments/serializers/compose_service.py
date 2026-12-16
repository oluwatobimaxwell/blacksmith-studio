"""A service in the project's Compose file."""

from __future__ import annotations

from rest_framework import serializers

from apps.deployments.serializers.target_port import TargetPortSerializer

__all__ = ['ComposeServiceSerializer']


class ComposeServiceSerializer(serializers.Serializer):
    name = serializers.CharField()
    #: Where the file says it listens; null where it does not say.
    port = serializers.IntegerField(allow_null=True)
    #: The ports it opens on the server, as the file says.
    ports = TargetPortSerializer(many=True)
    main_address = serializers.CharField()
    address = serializers.CharField()
