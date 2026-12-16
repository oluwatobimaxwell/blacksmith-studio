"""How a project deploys to its workspace's infrastructures, where each kind of environment goes, and the
infrastructures it can pick."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.machines.services import MachineAddresses

from apps.deployments.enums import EnvironmentKind
from apps.deployments.models import DeploySetup
from apps.deployments.services import DeploySetups
from apps.deployments.serializers.deploy_target import DeployTargetSerializer
from apps.deployments.serializers.infrastructure_choice import InfrastructureChoiceSerializer
from apps.deployments.serializers.web_service import WebServiceSerializer

__all__ = ['DeploySetupSerializer']


class DeploySetupSerializer(serializers.ModelSerializer):
    """`compose_file` and `web_services` are the defaults; `targets` holds where each kind goes and what it overrides.
    `*_target` name each kind's infrastructure alone."""

    production_target = serializers.SerializerMethodField()
    staging_target = serializers.SerializerMethodField()
    feature_target = serializers.SerializerMethodField()
    targets = DeployTargetSerializer(many=True, read_only=True)
    web_services = WebServiceSerializer(many=True, read_only=True)
    infrastructures = serializers.SerializerMethodField()
    #: Whether deploys can be served at an address here at all.
    addresses_ready = serializers.SerializerMethodField()
    #: Whether whoever asks may change it, deploy, and see the variables.
    can_manage = serializers.SerializerMethodField()
    #: The project's workspace, whose servers these are.
    workspace_id = serializers.UUIDField(source='project.organization_id', read_only=True)
    #: `owner/name` on GitHub, for links to its files.
    repo_full_name = serializers.CharField(source='project.repo_full_name', read_only=True)
    #: Whether whoever asks may link a server to the workspace: before it has one, staging offers to.
    can_link_machines = serializers.SerializerMethodField()

    class Meta:
        model = DeploySetup
        fields = [
            'production_target', 'staging_target', 'feature_target', 'targets', 'compose_file', 'web_services', 'infrastructures',
            'addresses_ready', 'can_manage', 'workspace_id',
            'can_link_machines', 'repo_full_name',
        ]
        read_only_fields = fields

    @extend_schema_field(serializers.UUIDField(allow_null=True))
    def get_production_target(self, setup: DeploySetup) -> str | None:
        return self._target(setup, EnvironmentKind.PRODUCTION)

    @extend_schema_field(serializers.UUIDField(allow_null=True))
    def get_staging_target(self, setup: DeploySetup) -> str | None:
        return self._target(setup, EnvironmentKind.STAGING)

    @extend_schema_field(serializers.UUIDField(allow_null=True))
    def get_feature_target(self, setup: DeploySetup) -> str | None:
        return self._target(setup, EnvironmentKind.FEATURE)

    @staticmethod
    def _target(setup: DeploySetup, kind: str) -> str | None:
        infrastructure = DeploySetups.target(setup, kind)
        return str(infrastructure.pk) if infrastructure is not None else None

    @extend_schema_field(InfrastructureChoiceSerializer(many=True))
    def get_infrastructures(self, setup: DeploySetup) -> list[dict]:
        return InfrastructureChoiceSerializer(self.context.get('infrastructures', []), many=True).data

    def get_addresses_ready(self, setup: DeploySetup) -> bool:
        return MachineAddresses.available()

    def get_can_manage(self, setup: DeploySetup) -> bool:
        return bool(self.context.get('can_manage'))

    def get_can_link_machines(self, setup: DeploySetup) -> bool:
        return bool(self.context.get('can_link_machines'))
