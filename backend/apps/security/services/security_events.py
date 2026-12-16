"""`SecurityEvents` — telling a project's open pages that a scan moved on, or that its findings changed."""

from __future__ import annotations

from typing import Any

from apps.security.models import SecurityScan

__all__ = ['SecurityEvents']


class SecurityEvents:
    @staticmethod
    def scan_changed(scan: SecurityScan) -> None:
        """Pushed on the project's channel: the page reads its findings and scans again."""
        from apps.realtime_v2.bus import RealtimeBus

        RealtimeBus.security.publish(scan.project_id, 'scan_changed', scan_id=str(scan.pk), status=scan.status)

    @staticmethod
    def findings_changed(project_id: Any) -> None:
        """Pushed on the project's channel once findings were muted, opened again or given a ticket, by a person or a
        teammate: the page reads them again."""
        from apps.realtime_v2.bus import RealtimeBus

        RealtimeBus.security.publish(project_id, 'findings_changed', findings_changed=True)
