"""An environment to add, or what changes about one: its name, its type, the branch it deploys (empty for the default
one), and the infrastructure it deploys to (none to deploy nowhere). Every field of a change is optional."""

from __future__ import annotations

from rest_framework import serializers

from apps.deployments.enums import EnvironmentKind

__all__ = ['DeployTargetCreateSerializer', 'DeployTargetChangeSerializer']


class DeployTargetCreateSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=63)
    kind = serializers.ChoiceField(choices=EnvironmentKind.choices)
    branch = serializers.CharField(max_length=255, required=False, allow_blank=True)


class DeployTargetChangeSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=63, required=False)
    kind = serializers.ChoiceField(choices=EnvironmentKind.choices, required=False)
    branch = serializers.CharField(max_length=255, required=False, allow_blank=True)
    infrastructure = serializers.UUIDField(required=False, allow_null=True)
