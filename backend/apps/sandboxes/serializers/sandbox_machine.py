"""A sandbox as the ticket's page shows it: its state, what it is doing, and its last reading."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.sandboxes.enums import OperationKind, SandboxState
from apps.sandboxes.models import Sandbox

__all__ = ['MachineReadingSerializer', 'SandboxMachineSerializer', 'SandboxMachinesSerializer']


class MachineReadingSerializer(serializers.Serializer):
    at = serializers.DateTimeField()
    #: Of its whole CPU allowance.
    cpu_percent = serializers.FloatField()
    cpus = serializers.FloatField()
    memory_bytes = serializers.IntegerField()
    memory_limit_bytes = serializers.IntegerField()
    network_in_bytes = serializers.IntegerField()
    network_out_bytes = serializers.IntegerField()
    processes = serializers.IntegerField()


class SandboxMachineSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source='container_name', read_only=True)
    state = serializers.ChoiceField(choices=SandboxState.choices, read_only=True)
    #: The work holding it now, or null when it waits between runs.
    busy_with = serializers.SerializerMethodField()
    reading = MachineReadingSerializer(allow_null=True, read_only=True, default=None)

    class Meta:
        model = Sandbox
        fields = [
            'id', 'name', 'state', 'busy_with', 'message', 'os_name', 'kernel', 'arch',
            'created_at', 'ready_at', 'ended_at', 'reading',
        ]
        read_only_fields = fields

    @extend_schema_field(serializers.ChoiceField(choices=OperationKind.choices, allow_null=True))
    def get_busy_with(self, record: Sandbox) -> str | None:
        leases = getattr(record, 'open_leases', None)
        return leases[-1].kind if leases else None


class SandboxMachinesSerializer(serializers.Serializer):
    #: The ticket's, or for a project session's sandboxes None and `session_id` set.
    task_id = serializers.UUIDField(allow_null=True)
    session_id = serializers.UUIDField(allow_null=True)
    at = serializers.DateTimeField()
    machines = SandboxMachineSerializer(many=True)
