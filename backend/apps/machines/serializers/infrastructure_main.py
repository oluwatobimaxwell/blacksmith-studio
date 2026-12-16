from rest_framework import serializers

__all__ = ['InfrastructureMainSerializer']


class InfrastructureMainSerializer(serializers.Serializer):
    """The manager to make the infrastructure's main server."""

    machine = serializers.UUIDField()
