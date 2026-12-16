"""A node of an infrastructure a project can deploy to."""

from __future__ import annotations

from rest_framework import serializers

from apps.machines.models import Machine

__all__ = ['MachineChoiceSerializer']


class MachineChoiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Machine
        fields = ['id', 'name', 'state', 'public_ip', 'reach', 'role']
        read_only_fields = fields
