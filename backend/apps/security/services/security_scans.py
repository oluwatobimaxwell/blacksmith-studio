"""`SecurityScans` — asking for a scan of a project, and running one."""

from __future__ import annotations

import logging
from typing import Any

from django.db import transaction
from django.utils import timezone

from apps.security.enums import SCAN_UNDER_WAY, ScanStatus, ScanTrigger
from apps.security.models import SecurityScan, SecuritySettings
from apps.security.services.finding_merge import FindingMerge
from apps.security.services.gitleaks_report import GitleaksReport
from apps.security.services.infrastructure_checks import InfrastructureChecks
from apps.security.services.kics_report import KicsReport
from apps.security.services.live_environments import LiveEnvironments
from apps.security.services.lockfile_ecosystems import LockfileEcosystems
from apps.security.services.osv_mirror import OsvMirror
from apps.security.services.osv_report import OsvReport
from apps.security.services.project_map import ProjectMap
from apps.security.exceptions import ScannerBusy, ScannerError
from apps.security.services.scanner_box import TREE, WORKDIR, ScannerBox
from apps.security.services.security_events import SecurityEvents

__all__ = ['SecurityScans']

logger = logging.getLogger(__name__)

UNEXPECTED = 'The scan stopped unexpectedly. It will run again tonight.'
#: Given up on after waiting this long for a machine with room.
NO_ROOM = 'No machine was free to scan on. Scan again to retry; it also runs tonight.'


class SecurityScans:
    """One scan per project at a time: asked for while one waits or runs, the one already there answers."""

    @transaction.atomic
    def request(self, project: Any, *, trigger: str, countdown: int = 0) -> SecurityScan | None:
        """The scan to come, queued and handed to a worker `countdown` seconds from now; None for a project with no
        repository, or whose settings do not want a scan from `trigger` (a manual scan runs anyway)."""
        from apps.security.tasks import run_security_scan

        if not project.repo_full_name:
            return None
        if not SecuritySettings.of(project).wants(trigger, self._last_scheduled(project)):
            return None
        under_way = SecurityScan.objects.select_for_update().filter(
            project=project, status__in=SCAN_UNDER_WAY,
        ).first()
        if under_way is not None:
            return under_way
        scan = SecurityScan.objects.create(project=project, trigger=trigger)
        transaction.on_commit(lambda: run_security_scan.apply_async((str(scan.pk),), countdown=countdown))
        SecurityEvents.scan_changed(scan)
        return scan

    def run(self, scan: SecurityScan, *, last_try: bool = True) -> SecurityScan:
        """Scans once a machine has room, and only then says it is running. With none free it raises `ScannerBusy`,
        the scan still waiting, for its caller to ask again; on the `last_try` it fails instead."""
        try:
            with ScannerBox(scan.project) as box:
                self._move(scan, ScanStatus.RUNNING, started_at=timezone.now())
                live = LiveEnvironments.of(scan.project)
                found, tools = InfrastructureChecks().findings(live), {'live-checks'}
                scan.commit_sha = box.clone()
                scan.tool_versions = box.versions()
                files = box.files()
                scan.project_map = ProjectMap.of(files, live)
                ecosystems = LockfileEcosystems.of(files)
                found += GitleaksReport(TREE).findings(box.scan_secrets())
                found += KicsReport(TREE, WORKDIR).findings(box.scan_config())
                tools |= {'gitleaks', 'kics'}
                databases = OsvMirror().read_urls(ecosystems)
                if len(databases) < len(ecosystems):
                    # Packages are left as they were rather than all marked fixed: the mirror has not copied a
                    # database this repository needs yet.
                    logger.warning('security: no OSV database yet for %s', sorted(set(ecosystems) - set(databases)))
                else:
                    if ecosystems:
                        box.fetch_databases(databases)
                        found += OsvReport(TREE).findings(box.scan_packages())
                    tools.add('osv-scanner')
            scan.counts = FindingMerge().apply(scan, found, tools=tools)
            self._move(scan, ScanStatus.DONE, ended_at=timezone.now())
        except ScannerBusy:
            if not last_try:
                raise
            self._move(scan, ScanStatus.FAILED, ended_at=timezone.now(), message=NO_ROOM)
        except ScannerError as exc:
            self._move(scan, ScanStatus.FAILED, ended_at=timezone.now(), message=str(exc))
        except Exception:
            logger.exception('security: scan %s failed', scan.pk)
            self._move(scan, ScanStatus.FAILED, ended_at=timezone.now(), message=UNEXPECTED)
        return scan

    @staticmethod
    def _last_scheduled(project: Any):
        """When the project's last scheduled scan that finished was asked for, for a weekly schedule."""
        return SecurityScan.objects.filter(
            project=project, trigger=ScanTrigger.NIGHTLY, status=ScanStatus.DONE,
        ).order_by('-created_at').values_list('created_at', flat=True).first()

    @staticmethod
    def _move(scan: SecurityScan, status: str, **fields: Any) -> None:
        scan.status = status
        for name, value in fields.items():
            setattr(scan, name, value)
        scan.save()
        SecurityEvents.scan_changed(scan)
