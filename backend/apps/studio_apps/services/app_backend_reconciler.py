"""`AppBackendReconciler` — every installation's hosted backend running as it should, or stopped."""

from __future__ import annotations

import logging

from django.db.models import Q

from apps.studio_apps.models import AppInstallation, BackendState, InstallationStatus
from apps.studio_apps.services.app_backend_runner import AppBackendRunner

logger = logging.getLogger(__name__)

__all__ = ['AppBackendReconciler']


class AppBackendReconciler:
    """Backends run while their app is installed: this starts the ones that should run and do not, a container that
    crashed or a node that restarted, and stops the ones whose app was suspended or removed. One installation's
    trouble does not stop the others."""

    def __init__(self, runner: AppBackendRunner | None = None) -> None:
        self._runner = runner or AppBackendRunner()

    def run(self) -> dict[str, int]:
        installations = (
            AppInstallation.objects.filter(app__is_built_in=False, app__developer__isnull=True, version__isnull=False)
            .filter(
                Q(status=InstallationStatus.ACTIVE)
                | (Q(backend__isnull=False) & ~Q(backend__state=BackendState.STOPPED))
            )
            .select_related('version', 'app')
        )
        counts = {'running': 0, 'stopped': 0, 'failed': 0}
        for installation in installations:
            try:
                backend = self._runner.bring_up(installation)
            except Exception:  # noqa: BLE001 — one backend's trouble is not the others'
                logger.exception('app backend: could not reconcile %s', installation.pk)
                counts['failed'] += 1
                continue
            counts['running' if backend and backend.state == BackendState.RUNNING else 'stopped'] += 1
        return counts
