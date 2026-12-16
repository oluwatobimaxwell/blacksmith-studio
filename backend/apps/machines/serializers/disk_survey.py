from rest_framework import serializers

from apps.machines.serializers.disk_part import DiskPartSerializer
from apps.machines.serializers.disk_volume import DiskVolumeSerializer

__all__ = ['DiskSurveySerializer']


class DiskSurveySerializer(serializers.Serializer):
    """What Docker takes up on the server: images, build cache and stopped containers, and each unused volume."""

    images = DiskPartSerializer()
    build_cache = DiskPartSerializer()
    containers = DiskPartSerializer()
    volumes = DiskVolumeSerializer(many=True)
