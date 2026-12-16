from rest_framework import serializers

__all__ = ['SprintViewSerializer']


class SprintViewSerializer(serializers.Serializer):
    """A sprint's page."""

    sprint = serializers.UUIDField()
