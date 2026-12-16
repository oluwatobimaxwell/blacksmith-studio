from rest_framework import serializers

from apps.machines.serializers.machine_shares import MachineSharesSerializer

__all__ = ['MachinePointSerializer']


class MachinePointSerializer(MachineSharesSerializer):
    """One step of a machine's graph; None where it was not heard from."""

    at = serializers.DateTimeField()
