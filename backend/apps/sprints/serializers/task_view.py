from rest_framework import serializers

__all__ = ['TaskViewSerializer']


class TaskViewSerializer(serializers.Serializer):
    """A ticket's page, or its studio."""

    task = serializers.UUIDField()
