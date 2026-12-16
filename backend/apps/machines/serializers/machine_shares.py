from rest_framework import serializers

__all__ = ['MachineSharesSerializer']


class MachineSharesSerializer(serializers.Serializer):
    """How busy a machine is: CPU, memory and disk out of 100, and its containers; None for what it did not say."""

    cpu = serializers.FloatField(allow_null=True)
    memory = serializers.FloatField(allow_null=True)
    disk = serializers.FloatField(allow_null=True)
    containers = serializers.FloatField(allow_null=True)
