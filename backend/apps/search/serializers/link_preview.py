from rest_framework import serializers

__all__ = ['LinkPreviewSerializer']


class LinkPreviewSerializer(serializers.Serializer):
    """What a link points at, as its card shows it. The image is an https address on the linked site, or empty."""

    url = serializers.CharField()
    title = serializers.CharField()
    description = serializers.CharField(allow_blank=True)
    image = serializers.CharField(allow_blank=True)
    site_name = serializers.CharField(allow_blank=True)
