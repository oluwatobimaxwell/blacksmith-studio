"""Where a project's security stands (`SecurityOverview`)."""

from __future__ import annotations

from rest_framework import serializers

from apps.security.serializers.by_status import ByStatusSerializer
from apps.security.serializers.open_by_severity import OpenBySeveritySerializer
from apps.security.serializers.security_scan import SecurityScanSerializer
from apps.security.serializers.security_settings import SecuritySettingsSerializer

__all__ = ['SecurityOverviewSerializer']


class SecurityOverviewSerializer(serializers.Serializer):
    latest_scan = SecurityScanSerializer(allow_null=True, help_text='The last scan that finished, or failed.')
    scan_under_way = SecurityScanSerializer(allow_null=True, help_text='A scan waiting or running now.')
    open_by_severity = OpenBySeveritySerializer()
    by_status = ByStatusSerializer()
    has_repository = serializers.BooleanField(help_text='Without one there is nothing to scan.')
    repository = serializers.CharField(allow_blank=True, help_text='`owner/name` on GitHub, its default branch scanned.')
    settings = SecuritySettingsSerializer()
