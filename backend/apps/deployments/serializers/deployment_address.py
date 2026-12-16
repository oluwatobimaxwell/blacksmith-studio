"""Where one of a deploy's web services is served."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['DeploymentAddressSerializer']


class DeploymentAddressSerializer(serializers.Serializer):
    service = serializers.CharField()
    url = serializers.CharField()
