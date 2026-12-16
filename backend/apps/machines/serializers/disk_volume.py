from rest_framework import serializers

__all__ = ['DiskVolumeSerializer']


class DiskVolumeSerializer(serializers.Serializer):
    """A volume nothing on the server uses now: its name, size, the Compose project or stack it was made for, and the
    environment that is, where one is known."""

    name = serializers.CharField()
    size_bytes = serializers.IntegerField()
    project = serializers.CharField(allow_blank=True)
    created_at = serializers.CharField(allow_blank=True)
    environment = serializers.CharField(allow_blank=True, required=False, default='')
    is_taken_down = serializers.BooleanField(required=False, default=False)
