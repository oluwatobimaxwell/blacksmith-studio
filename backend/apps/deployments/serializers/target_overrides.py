"""What a deploy target sets differently from its project's defaults. Each key is there only when it is set; in a
change, one given as null goes back to the project's default."""

from __future__ import annotations

from rest_framework import serializers

from apps.deployments.serializers.target_port import TargetPortSerializer
from apps.deployments.serializers.target_resources import TargetResourcesSerializer
from apps.deployments.serializers.target_rolling_update import TargetRollingUpdateSerializer
from apps.deployments.serializers.web_service import WebServiceSerializer

__all__ = ['TargetOverridesSerializer']


class TargetOverridesSerializer(serializers.Serializer):
    compose_file = serializers.CharField(required=False, allow_null=True)
    #: Laid over the Compose file, in order.
    compose_files = serializers.ListField(child=serializers.CharField(), required=False, allow_null=True)
    web_services = WebServiceSerializer(many=True, required=False, allow_null=True)
    #: How many of each service run, by name.
    replicas = serializers.DictField(child=serializers.IntegerField(), required=False, allow_null=True)
    resources = serializers.DictField(child=TargetResourcesSerializer(), required=False, allow_null=True)
    #: The ports each service opens on the server, in place of its Compose file's, by name; an empty list opens none.
    ports = serializers.DictField(child=TargetPortSerializer(many=True), required=False, allow_null=True)
    #: The services whose every port on the server is given a free one at each deploy, in place of the Compose file's.
    auto_ports = serializers.ListField(child=serializers.CharField(), required=False, allow_null=True)
    rolling_update = TargetRollingUpdateSerializer(required=False, allow_null=True)
    #: How long a deploy waits for its services to be healthy before it fails.
    health_wait_seconds = serializers.IntegerField(required=False, allow_null=True)

    def to_representation(self, instance):
        """Only what is set: a key left out follows the project's default."""
        return {key: value for key, value in super().to_representation(instance).items() if value is not None}
