"""An environment a project's people made: its name and type, where it deploys, and what it does differently there."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.deployments.models import DeployTarget
from apps.deployments.services.environment_removal import EnvironmentRemoval
from apps.deployments.services.environment_runtime import EnvironmentRuntime
from apps.deployments.services.environment_servers import EnvironmentServers
from apps.deployments.services.target_deploys import TargetDeploys
from apps.deployments.services.target_redeploys import TargetRedeploys
from apps.deployments.serializers.deployment import DeploymentSerializer
from apps.deployments.serializers.removal_plan import RemovalPlanSerializer
from apps.deployments.serializers.runtime_health import RuntimeHealthSerializer
from apps.deployments.serializers.servers_summary import ServersSummarySerializer
from apps.deployments.serializers.target_overrides import TargetOverridesSerializer

__all__ = ['DeployTargetSerializer']


class DeployTargetSerializer(serializers.ModelSerializer):
    """`infrastructure` none while it deploys nowhere; its overrides wait for the next one."""

    overrides = TargetOverridesSerializer(read_only=True)
    #: Whether something it deploys to runs what it was before a setting changed, and takes the change on a redeploy.
    needs_redeploy = serializers.SerializerMethodField()
    #: What removing it does to its servers; with the request, whether whoever asks may remove them.
    removal = serializers.SerializerMethodField()
    #: Why a Deploy button does not deploy it; empty when it does.
    deploy_refusal = serializers.SerializerMethodField()
    #: Its newest deploy, and what it serves now; none before either.
    latest = serializers.SerializerMethodField()
    live = serializers.SerializerMethodField()
    #: Whether what it serves is running now, as its servers last reported.
    runtime = serializers.SerializerMethodField()
    #: Its infrastructure by name and how many of its servers are online; none while it deploys nowhere.
    servers = serializers.SerializerMethodField()

    class Meta:
        model = DeployTarget
        fields = ['id', 'name', 'kind', 'branch', 'infrastructure', 'overrides', 'needs_redeploy', 'removal', 'deploy_refusal', 'latest', 'live', 'runtime', 'servers', 'created_at']
        read_only_fields = fields

    def get_needs_redeploy(self, target: DeployTarget) -> bool:
        return bool(TargetRedeploys.stale(target))

    def get_deploy_refusal(self, target: DeployTarget) -> str:
        return self._deploys(target).refusal()

    @extend_schema_field(DeploymentSerializer(allow_null=True))
    def get_latest(self, target: DeployTarget) -> dict | None:
        newest = self._deploys(target).newest()
        return DeploymentSerializer(newest).data if newest else None

    @extend_schema_field(DeploymentSerializer(allow_null=True))
    def get_live(self, target: DeployTarget) -> dict | None:
        serving = self._deploys(target).serving()
        return DeploymentSerializer(serving).data if serving else None

    @extend_schema_field(RuntimeHealthSerializer)
    def get_runtime(self, target: DeployTarget) -> dict:
        return RuntimeHealthSerializer(EnvironmentRuntime.of(self._deploys(target).served())).data

    @extend_schema_field(ServersSummarySerializer(allow_null=True))
    def get_servers(self, target: DeployTarget) -> dict | None:
        summary = EnvironmentServers.of(target)
        return ServersSummarySerializer(summary).data if summary else None

    def _deploys(self, target: DeployTarget) -> TargetDeploys:
        """One for each environment listed, so its records and what they serve are read once for every field."""
        held = self.__dict__.setdefault('_target_deploys', {})
        if target.pk not in held:
            held[target.pk] = TargetDeploys(target)
        return held[target.pk]

    @extend_schema_field(RemovalPlanSerializer)
    def get_removal(self, target: DeployTarget) -> dict:
        request = self.context.get('request')
        allowed = request is not None and EnvironmentRemoval.may_remove_servers(request, target)
        return RemovalPlanSerializer(EnvironmentRemoval.plan(target, can_manage_machines=allowed)).data
