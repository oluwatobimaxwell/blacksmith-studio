from rest_framework import serializers

__all__ = ['MachineDiskCleanSerializer']


class MachineDiskCleanSerializer(serializers.Serializer):
    """What to free on the server: unused images, build cache, stopped containers, and the unused volumes named,
    each of which was in its latest survey."""

    containers = serializers.BooleanField(default=False)
    images = serializers.BooleanField(default=False)
    build_cache = serializers.BooleanField(default=False)
    volumes = serializers.ListField(child=serializers.CharField(max_length=255), default=list, max_length=200)
