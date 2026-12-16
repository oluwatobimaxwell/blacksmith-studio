"""What may change about how a project deploys. Every field is optional; one left out is kept."""

from __future__ import annotations

from rest_framework import serializers

from apps.deployments.serializers.web_service import WebServiceSerializer

__all__ = ['DeploySetupUpdateSerializer']


class DeploySetupUpdateSerializer(serializers.Serializer):
    production_target = serializers.UUIDField(required=False, allow_null=True)
    staging_target = serializers.UUIDField(required=False, allow_null=True)
    feature_target = serializers.UUIDField(required=False, allow_null=True)
    compose_file = serializers.CharField(required=False, max_length=255)
    web_services = WebServiceSerializer(many=True, required=False)
