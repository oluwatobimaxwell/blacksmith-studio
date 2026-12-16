from rest_framework import serializers

from apps.machines.serializers.machine import MachineNameSerializer

__all__ = ['MachineLinkSerializer']


class MachineLinkSerializer(MachineNameSerializer):
    """A machine to link: its name, and the project it is linked for, which then has it as its own."""

    project = serializers.UUIDField(required=False, allow_null=True)
