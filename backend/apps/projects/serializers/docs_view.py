from rest_framework import serializers

__all__ = ['DocsViewSerializer']


class DocsViewSerializer(serializers.Serializer):
    """The Docs page: the doc in the app open on it, or the one in the repository, by its path."""

    doc = serializers.UUIDField(required=False)
    path = serializers.CharField(max_length=500, required=False)
