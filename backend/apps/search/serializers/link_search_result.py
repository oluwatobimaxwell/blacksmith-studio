from rest_framework import serializers

from apps.search.serializers.link_preview import LinkPreviewSerializer

__all__ = ['LinkSearchResultSerializer']


class LinkSearchResultSerializer(serializers.Serializer):
    """A link's preview, or null when the page gave none or could not be read."""

    preview = LinkPreviewSerializer(allow_null=True)
