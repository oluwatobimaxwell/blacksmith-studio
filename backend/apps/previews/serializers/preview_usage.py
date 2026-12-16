from __future__ import annotations

from rest_framework import serializers

__all__ = ['PreviewUsageSerializer']


class PreviewUsageSerializer(serializers.Serializer):
    #: Previews with a release up, asleep or not.
    running = serializers.IntegerField()
    #: The most the plan allows at once; null is no limit.
    limit = serializers.IntegerField(allow_null=True)
