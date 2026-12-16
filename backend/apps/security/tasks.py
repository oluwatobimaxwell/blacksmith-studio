"""Scans run on a worker: asked for by a push, the night, or "Scan now"."""

from __future__ import annotations

import random

from celery import shared_task

__all__ = ['nightly_security_scans', 'refresh_osv_mirror', 'run_security_scan']


#: How long a scan waits for a machine with room before asking again, spread so scans refused together do not all
#: ask again at once; with `WAITS`, about two hours in all before it fails.
WAIT_SECONDS = (60, 240)
WAITS = 48
#: The nightly scans start spread over this long, rather than all asking for a machine in the same second.
NIGHTLY_SPREAD_SECONDS = 30 * 60


# On the codebase queue: its worker is the one that may ask the launcher for containers. A scan that finds no machine
# free stays waiting and is asked again.
@shared_task(bind=True, name='security.run_scan', queue='codebase', ignore_result=True, soft_time_limit=1500, time_limit=1560, max_retries=WAITS)
def run_security_scan(self, scan_id: str) -> None:
    from apps.security.enums import ScanStatus
    from apps.security.exceptions import ScannerBusy
    from apps.security.models import SecurityScan
    from apps.security.services import SecurityScans

    scan = SecurityScan.objects.select_related('project').filter(pk=scan_id, status=ScanStatus.QUEUED).first()
    if scan is None:
        return
    try:
        SecurityScans().run(scan, last_try=self.request.retries >= self.max_retries)
    except ScannerBusy:
        raise self.retry(countdown=random.randint(*WAIT_SECONDS))


@shared_task(name='security.nightly_scans', ignore_result=True)
def nightly_security_scans() -> None:
    """Every project with a repository, each starting at a random moment within the spread; `request` leaves out those
    whose schedule does not want one tonight."""
    from apps.projects.models import Project

    from apps.security.enums import ScanTrigger
    from apps.security.services import SecurityScans

    scans = SecurityScans()
    for project in Project.objects.exclude(repo_full_name='').iterator():
        scans.request(project, trigger=ScanTrigger.NIGHTLY, countdown=random.randint(0, NIGHTLY_SPREAD_SECONDS))


@shared_task(name='security.refresh_osv_mirror', ignore_result=True)
def refresh_osv_mirror() -> None:
    from apps.security.services import OsvMirror

    OsvMirror().refresh()
