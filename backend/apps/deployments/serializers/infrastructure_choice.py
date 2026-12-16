"""A workspace infrastructure a project can deploy its environments to, with its nodes."""

from __future__ import annotations

from rest_framework import serializers

from apps.machines.models import Infrastructure
from apps.machines.serializers import DeployModeField, MainNodeField

from apps.deployments.serializers.machine_choice import MachineChoiceSerializer

__all__ = ['InfrastructureChoiceSerializer']


class InfrastructureChoiceSerializer(serializers.ModelSerializer):
    nodes = MachineChoiceSerializer(many=True, read_only=True)
    mode = DeployModeField()
    main = MainNodeField()

    class Meta:
        model = Infrastructure
        fields = ['id', 'name', 'project', 'mode', 'main', 'nodes']
        read_only_fields = fields
