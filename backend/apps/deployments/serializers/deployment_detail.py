"""A deploy with its log: whole, or only what comes after the cursor already read, with the cursor to ask after next."""

from __future__ import annotations

from rest_framework import serializers

from apps.deployments.models import Deployment
from apps.deployments.serializers.deployment import DeploymentSerializer

__all__ = ['DeploymentDetailSerializer']


class DeploymentDetailSerializer(DeploymentSerializer):
    #: Its build log after the cursor asked after; the whole of it when none was.
    log = serializers.SerializerMethodField()
    #: Its build log's length in characters: ask after this next.
    log_cursor = serializers.SerializerMethodField()

    class Meta(DeploymentSerializer.Meta):
        fields = [*DeploymentSerializer.Meta.fields, 'log', 'log_cursor']
        read_only_fields = fields

    def get_log(self, deployment: Deployment) -> str:
        return deployment.log_after if hasattr(deployment, 'log_after') else deployment.log

    def get_log_cursor(self, deployment: Deployment) -> int:
        return deployment.log_cursor if hasattr(deployment, 'log_cursor') else len(deployment.log)
