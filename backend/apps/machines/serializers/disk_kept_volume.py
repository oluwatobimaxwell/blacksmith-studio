from rest_framework import serializers

__all__ = ['DiskKeptVolumeSerializer']


class DiskKeptVolumeSerializer(serializers.Serializer):
    """A volume a cleanup was asked to remove and kept, with why."""

    name = serializers.CharField()
    reason = serializers.CharField()
