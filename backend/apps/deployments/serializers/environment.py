"""An environment: what is live at its address, and its newest deploy."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.deployments.models import Deployment, Environment
from apps.deployments.services.deployments import Deployments
from apps.deployments.services.environment_runtime import EnvironmentRuntime
from apps.deployments.serializers.deployment import DeploymentSerializer
from apps.deployments.serializers.runtime_health import RuntimeHealthSerializer

__all__ = ['EnvironmentSerializer']


class EnvironmentSerializer(serializers.ModelSerializer):
    latest = serializers.SerializerMethodField()
    live = serializers.SerializerMethodField()
    #: Whether what it serves is running now, as its servers last reported.
    runtime = serializers.SerializerMethodField()

    class Meta:
        model = Environment
        fields = ['id', 'kind', 'branch', 'label', 'taken_down_at', 'latest', 'live', 'runtime']
        read_only_fields = fields

    @extend_schema_field(DeploymentSerializer(allow_null=True))
    def get_latest(self, environment: Environment) -> dict | None:
        """The newest deploy, running or ended."""
        return self._shown(environment.deployments.order_by('-created_at').first())

    @extend_schema_field(DeploymentSerializer(allow_null=True))
    def get_live(self, environment: Environment) -> dict | None:
        """The newest that went live: what its address serves."""
        return self._shown(self._served(environment))

    @extend_schema_field(RuntimeHealthSerializer)
    def get_runtime(self, environment: Environment) -> dict:
        served = self._served(environment)
        return RuntimeHealthSerializer(EnvironmentRuntime.of([served] if served else [])).data

    def _served(self, environment: Environment) -> Deployment | None:
        """What it serves, read once for both fields that show it."""
        held = self.__dict__.setdefault('_served_by_environment', {})
        if environment.pk not in held:
            held[environment.pk] = Deployments.served(environment)
        return held[environment.pk]

    @staticmethod
    def _shown(deployment: Deployment | None) -> dict | None:
        return DeploymentSerializer(deployment).data if deployment else None
