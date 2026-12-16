"""An environment as an overview shows it: its name and type, and what its health is read from. The same fields as
`DeployTargetSerializer`, without what only its own page needs."""

from __future__ import annotations

from apps.deployments.serializers.deploy_target import DeployTargetSerializer

__all__ = ['EnvironmentGlanceSerializer']


class EnvironmentGlanceSerializer(DeployTargetSerializer):
    class Meta(DeployTargetSerializer.Meta):
        fields = ['id', 'name', 'kind', 'infrastructure', 'needs_redeploy', 'deploy_refusal', 'latest', 'live', 'runtime']
        read_only_fields = fields
