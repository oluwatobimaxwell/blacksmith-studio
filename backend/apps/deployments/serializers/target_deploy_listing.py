"""An environment's deploys in Infrastructures, and those it serves now."""

from __future__ import annotations

from rest_framework import serializers

from apps.deployments.serializers.deployment import DeploymentSerializer

__all__ = ['TargetDeployListingSerializer']


class TargetDeployListingSerializer(serializers.Serializer):
    deployments = DeploymentSerializer(many=True)
    live = serializers.ListField(child=serializers.UUIDField())
