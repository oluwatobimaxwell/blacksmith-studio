from rest_framework import serializers


class _ProjectCountsSerializer(serializers.Serializer):
    active = serializers.IntegerField()
    archived = serializers.IntegerField()


class WorkspaceSummarySerializer(serializers.Serializer):
    """A workspace at a glance: its projects and its people."""

    projects = _ProjectCountsSerializer()
    members = serializers.IntegerField()
