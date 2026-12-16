"""`SecurityOverview` — where a project's security stands, for the top of its page."""

from __future__ import annotations

from typing import Any

from django.db.models import Count

from apps.security.enums import SCAN_UNDER_WAY, FindingStatus, Severity
from apps.security.models import SecurityFinding, SecurityScan, SecuritySettings

__all__ = ['SecurityOverview']


class SecurityOverview:
    @staticmethod
    def of(project: Any) -> dict[str, Any]:
        """The latest scan, one under way if there is, the open findings by severity, and the settings."""
        scans = SecurityScan.objects.filter(project=project)
        findings = SecurityFinding.objects.filter(project=project)
        counted = dict(
            findings.filter(status=FindingStatus.OPEN).values_list('severity').annotate(total=Count('id')).values_list('severity', 'total'),
        )
        by_status = dict(findings.values_list('status').annotate(total=Count('id')).values_list('status', 'total'))
        return {
            'latest_scan': scans.exclude(status__in=SCAN_UNDER_WAY).first(),
            'scan_under_way': scans.filter(status__in=SCAN_UNDER_WAY).first(),
            'open_by_severity': {severity: counted.get(severity, 0) for severity in Severity.values},
            'by_status': {status: by_status.get(status, 0) for status in FindingStatus.values},
            'has_repository': bool(project.repo_full_name),
            'repository': project.repo_full_name,
            'settings': SecuritySettings.of(project),
        }
