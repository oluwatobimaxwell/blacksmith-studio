"""`FindingMerge` — a scan's findings, matched against what earlier scans found."""

from __future__ import annotations

from django.db import transaction
from django.utils import timezone

from apps.security.enums import FindingStatus
from apps.security.models import SecurityFinding, SecurityScan
from apps.security.services.found_finding import FoundFinding

__all__ = ['FindingMerge']


class FindingMerge:
    """By fingerprint: new, it is opened; seen again, it keeps its history and status (a muted one stays muted, a
    fixed one that came back opens again); not seen, an open one is fixed by this scan. Only the tools that ran can
    fix what they found: a scan that skipped packages fixes no package."""

    @transaction.atomic
    def apply(self, scan: SecurityScan, found: list[FoundFinding], *, tools: set[str]) -> dict[str, int]:
        existing = {finding.fingerprint: finding for finding in SecurityFinding.objects.select_for_update().filter(project=scan.project)}
        seen: set[str] = set()
        counts = {'new': 0, 'seen': 0, 'fixed': 0, 'open': 0}
        for each in found:
            if each.fingerprint in seen:
                continue
            seen.add(each.fingerprint)
            finding = existing.get(each.fingerprint)
            if finding is None:
                self._open(scan, each)
                counts['new'] += 1
                continue
            finding.last_seen, finding.severity, finding.title, finding.location = scan, each.severity, each.title, each.location
            if finding.status == FindingStatus.FIXED:
                finding.status, finding.fixed_at = FindingStatus.OPEN, None
            finding.save(update_fields=['last_seen', 'severity', 'title', 'location', 'status', 'fixed_at', 'updated_at'])
            counts['seen'] += 1
        for fingerprint, finding in existing.items():
            if fingerprint not in seen and finding.tool in tools and finding.status == FindingStatus.OPEN:
                finding.status, finding.fixed_at = FindingStatus.FIXED, timezone.now()
                finding.save(update_fields=['status', 'fixed_at', 'updated_at'])
                counts['fixed'] += 1
        # What was left open after it, for the page's trend over scans.
        counts['open'] = SecurityFinding.objects.filter(project=scan.project, status=FindingStatus.OPEN).count()
        return counts

    @staticmethod
    def _open(scan: SecurityScan, each: FoundFinding) -> SecurityFinding:
        return SecurityFinding.objects.create(
            project=scan.project, fingerprint=each.fingerprint, kind=each.kind, tool=each.tool, rule=each.rule[:200],
            severity=each.severity, title=each.title[:300], description=each.description, location=each.location,
            first_seen=scan, last_seen=scan,
        )
