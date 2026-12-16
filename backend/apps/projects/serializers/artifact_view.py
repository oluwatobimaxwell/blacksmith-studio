from rest_framework import serializers

__all__ = ['ArtifactViewSerializer']


class ArtifactViewSerializer(serializers.Serializer):
    """Inside an artifact: the one asked from."""

    doc = serializers.UUIDField()
