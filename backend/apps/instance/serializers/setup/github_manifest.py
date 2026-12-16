from rest_framework import serializers


class GithubManifestSerializer(serializers.Serializer):
    """Where the browser posts the manifest, and the manifest, as GitHub's form field takes it."""

    post_url = serializers.URLField()
    manifest = serializers.JSONField()
