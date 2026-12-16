from rest_framework import serializers

from apps.deployments.enums import EnvironmentPage

__all__ = ['InfrastructuresViewSerializer']


class InfrastructuresViewSerializer(serializers.Serializer):
    """A page of an environment in Infrastructures: the environment, which of its pages, and the server whose page is
    open."""

    environment = serializers.UUIDField()
    page = serializers.ChoiceField(choices=EnvironmentPage.choices, required=False)
    server = serializers.UUIDField(required=False)
