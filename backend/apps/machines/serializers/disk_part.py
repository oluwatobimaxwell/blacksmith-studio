from rest_framework import serializers

__all__ = ['DiskPartSerializer']


class DiskPartSerializer(serializers.Serializer):
    """One kind of what Docker keeps on the server: how much there is and how much of it could go."""

    count = serializers.IntegerField(required=False)
    unused_count = serializers.IntegerField(required=False)
    stopped_count = serializers.IntegerField(required=False)
    size_bytes = serializers.IntegerField(required=False)
    reclaimable_bytes = serializers.IntegerField()
