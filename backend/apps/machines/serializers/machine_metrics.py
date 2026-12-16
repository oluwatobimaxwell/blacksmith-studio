from rest_framework import serializers

from apps.machines.serializers.machine_point import MachinePointSerializer

__all__ = ['MachineMetricsSerializer']


class MachineMetricsSerializer(serializers.Serializer):
    """How busy a machine was across a span, a point each step: CPU, memory and disk out of 100, and its containers."""

    span = serializers.CharField()
    points = MachinePointSerializer(many=True)
