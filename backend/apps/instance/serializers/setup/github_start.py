from rest_framework import serializers


class GithubStartSerializer(serializers.Serializer):
    """An organisation's login makes the App there; blank makes it on the owner's own account."""

    organization = serializers.CharField(max_length=100, allow_blank=True, required=False, default='')
