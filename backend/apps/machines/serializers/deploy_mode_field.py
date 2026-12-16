"""`DeployModeField` — how an infrastructure deploys: with Compose on one node, or as a Swarm stack across more."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.machines.enums import DeployMode
from apps.machines.services import Infrastructures

__all__ = ['DeployModeField']


@extend_schema_field(serializers.ChoiceField(choices=DeployMode.choices))
class DeployModeField(serializers.Field):
    def __init__(self, **kwargs) -> None:
        super().__init__(source='*', read_only=True, **kwargs)

    def to_representation(self, infrastructure) -> str:
        return Infrastructures.mode(infrastructure)
