"""One of a running deploy's containers, as its server last reported it."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['RuntimeContainerSerializer']


class RuntimeContainerSerializer(serializers.Serializer):
    name = serializers.CharField()
    service = serializers.CharField()
    image = serializers.CharField()
    #: Docker's: `running`, `restarting`, `exited`, …
    state = serializers.CharField()
    #: `healthy`, `unhealthy` or `starting`; empty without a health check.
    health = serializers.CharField(allow_blank=True)
    started_at = serializers.CharField(allow_blank=True)
    #: Published on its server, from outside: `80→8080/tcp`.
    ports = serializers.ListField(child=serializers.CharField())
    #: Listened on inside the project's network: `8080/tcp`. Empty from runners too old to say.
    exposed = serializers.ListField(child=serializers.CharField())
