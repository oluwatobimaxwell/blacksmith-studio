from rest_framework import serializers

from apps.machines.serializers.disk_cleanup_result import DiskCleanupResultSerializer
from apps.machines.serializers.disk_survey import DiskSurveySerializer

__all__ = ['MachineDiskSerializer']


class MachineDiskSerializer(serializers.Serializer):
    """A server's disk as the page shows it: the latest survey and when, what the runner is doing about it now
    (`surveying`, `cleaning`, or ''), why the last ask failed, and the last cleanup's result and when."""

    survey = DiskSurveySerializer(required=False, allow_null=True)
    surveyed_at = serializers.CharField(required=False, allow_blank=True)
    working = serializers.CharField(required=False, allow_blank=True)
    error = serializers.CharField(required=False, allow_blank=True)
    result = DiskCleanupResultSerializer(required=False, allow_null=True)
    cleaned_at = serializers.CharField(required=False, allow_blank=True)
