from rest_framework import serializers


class GithubInstalledSerializer(serializers.Serializer):
    """The App's install page, where the owner picks the repositories."""

    install_url = serializers.URLField()
