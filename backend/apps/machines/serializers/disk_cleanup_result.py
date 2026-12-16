from rest_framework import serializers

from apps.machines.serializers.disk_kept_volume import DiskKeptVolumeSerializer

__all__ = ['DiskCleanupResultSerializer']


class DiskCleanupResultSerializer(serializers.Serializer):
    """What the last cleanup freed, in all and by kind, the volumes it removed and those it kept, with why."""

    freed = serializers.DictField(child=serializers.IntegerField())
    freed_bytes = serializers.IntegerField()
    removed_volumes = serializers.ListField(child=serializers.CharField())
    failed = DiskKeptVolumeSerializer(many=True)
