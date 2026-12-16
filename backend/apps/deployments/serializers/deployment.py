"""A deploy, as an environment's history lists it."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from utils.display_name import display_name

from apps.deployments.models import Deployment
from apps.deployments.serializers.deployment_address import DeploymentAddressSerializer

__all__ = ['DeploymentSerializer']


class DeploymentSerializer(serializers.ModelSerializer):
    #: The first web service's: the environment's own address.
    url = serializers.SerializerMethodField()
    addresses = serializers.SerializerMethodField()
    started_by = serializers.SerializerMethodField()
    machine_name = serializers.SerializerMethodField()

    class Meta:
        model = Deployment
        fields = [
            'id', 'environment', 'state', 'stage', 'stage_service', 'copies_staging_data', 'trigger', 'started_by', 'branch', 'commit_sha', 'commit_message', 'url',
            'addresses', 'error',
            'machine_name', 'created_at', 'finished_at',
        ]
        read_only_fields = fields

    def get_url(self, deployment: Deployment) -> str:
        return deployment.site_url

    @extend_schema_field(DeploymentAddressSerializer(many=True))
    def get_addresses(self, deployment: Deployment) -> list[dict]:
        return [{'service': each['service'], 'url': f"https://{each['host']}"} for each in deployment.addresses or []]

    def get_started_by(self, deployment: Deployment) -> str:
        return display_name(deployment.started_by) if deployment.started_by else ''

    def get_machine_name(self, deployment: Deployment) -> str:
        return deployment.machine.name if deployment.machine else ''
