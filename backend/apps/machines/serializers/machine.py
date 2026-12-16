from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.machines.models import Machine
from apps.machines.services import AgentVersion, InstallCommand, MachineSamples
from apps.machines.serializers.machine_shares import MachineSharesSerializer

__all__ = ['MachineCommandSerializer', 'MachineNameSerializer', 'MachineSerializer']


class MachineSerializer(serializers.ModelSerializer):
    """A linked machine as the workspace settings list it. `facts` and `usage` are as its agent last said;
    `shares` how busy it is now, out of 100; `containers` what runs on it, each with its group; `public_ip` where its connection comes from, and `reach` whether
    we reached it there on ports 80 and 443. `is_outdated` when its agent is older than this backend, with the
    `update_command` that replaces it; empty otherwise. `updates_itself` when its agent replaces itself when asked, so
    the command is only the fallback. `swarm_error` why it could not join its infrastructure's other servers."""

    is_outdated = serializers.SerializerMethodField()
    update_command = serializers.SerializerMethodField()
    updates_itself = serializers.SerializerMethodField()
    shares = serializers.SerializerMethodField()
    #: The project its infrastructure is attached to, and its name; none and empty for one the workspace shares.
    project = serializers.UUIDField(source='infrastructure.project_id', allow_null=True, read_only=True)
    project_name = serializers.CharField(source='infrastructure.project.name', default='', read_only=True)

    class Meta:
        model = Machine
        fields = [
            'id', 'name', 'state', 'facts', 'usage', 'shares', 'containers', 'public_ip', 'reach', 'joined_at', 'last_seen_at',
            'created_at', 'is_outdated', 'update_command', 'updates_itself', 'infrastructure', 'role', 'swarm_error', 'project',
            'project_name',
        ]
        read_only_fields = fields

    @extend_schema_field(MachineSharesSerializer)
    def get_shares(self, machine: Machine) -> dict:
        return MachineSamples.shares(machine.facts, machine.usage)

    def get_is_outdated(self, machine: Machine) -> bool:
        return AgentVersion.is_outdated(machine)

    def get_update_command(self, machine: Machine) -> str:
        return InstallCommand.update_line() if AgentVersion.is_outdated(machine) else ''

    def get_updates_itself(self, machine: Machine) -> bool:
        return AgentVersion.updates_itself(machine)


class MachineNameSerializer(serializers.Serializer):
    """What a machine is called: given when it is linked, changed by renaming it."""

    name = serializers.CharField(max_length=80, trim_whitespace=True)


class MachineCommandSerializer(serializers.Serializer):
    """A machine waiting to join, and the one line that joins it, shown once."""

    machine = MachineSerializer()
    command = serializers.CharField()
