from rest_framework import serializers

from apps.machines.models import Infrastructure
from apps.machines.serializers.deploy_mode_field import DeployModeField
from apps.machines.serializers.machine import MachineSerializer
from apps.machines.serializers.infrastructure_target import InfrastructureTargetSerializer
from apps.machines.serializers.main_node_field import MainNodeField

__all__ = ['InfrastructureSerializer']


class InfrastructureSerializer(serializers.ModelSerializer):
    """An infrastructure as the workspace settings list it, with each of its nodes. `project` is the project it is
    attached to, `project_name` its name; none and empty for one the workspace shares. `mode` how it deploys: Compose
    on one node, a Swarm stack across more. `targets` the projects' kinds of environment that deploy to it. `main` the
    node its deploys run on; `handing_to` the manager becoming it,
    while what is pinned to it is copied over, and `handover_error` why the last handover did not happen."""

    nodes = MachineSerializer(many=True, read_only=True)
    project_name = serializers.CharField(source='project.name', default='', read_only=True)
    mode = DeployModeField()
    main = MainNodeField()
    targets = InfrastructureTargetSerializer(many=True, read_only=True)

    class Meta:
        model = Infrastructure
        fields = ['id', 'name', 'project', 'project_name', 'mode', 'main', 'handing_to', 'handover_error', 'targets', 'nodes', 'created_at']
        read_only_fields = fields
