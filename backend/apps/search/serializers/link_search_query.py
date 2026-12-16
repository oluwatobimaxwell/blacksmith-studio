from rest_framework import serializers

__all__ = ['LinkSearchQuerySerializer']


class LinkSearchQuerySerializer(serializers.Serializer):
    """The link to preview: a public https address."""

    url = serializers.URLField(max_length=2000)
