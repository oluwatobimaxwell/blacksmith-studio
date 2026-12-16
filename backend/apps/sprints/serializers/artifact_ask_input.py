from rest_framework import serializers

__all__ = ['ArtifactAskInputSerializer']


class ArtifactAskInputSerializer(serializers.Serializer):
    """Something asked of the agent from inside an artifact: a change, or a comment for it to answer."""

    document = serializers.UUIDField()
    body = serializers.CharField(max_length=16000)
