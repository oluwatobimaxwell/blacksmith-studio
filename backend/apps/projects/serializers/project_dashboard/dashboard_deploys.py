from __future__ import annotations

from rest_framework import serializers

from apps.deployments.serializers import DeployFiguresSerializer


class DashboardDeploysSerializer(serializers.Serializer):
    #: The environment the project's production deploys go to.
    environment = serializers.CharField()
    figures = DeployFiguresSerializer()
