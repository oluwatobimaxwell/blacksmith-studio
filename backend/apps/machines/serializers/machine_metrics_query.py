from rest_framework import serializers

from apps.machines.services.machine_samples import SPANS

__all__ = ['MachineMetricsQuerySerializer']


class MachineMetricsQuerySerializer(serializers.Serializer):
    span = serializers.ChoiceField(choices=list(SPANS), default='1h')
