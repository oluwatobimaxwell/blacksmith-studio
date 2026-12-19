"""`AppLifecycle`: what a change to an installation did, told to its backend as events and kept in its audit log."""

from __future__ import annotations

from typing import Any, ClassVar

from apps.studio_apps.models import AppAuditAction, AppEventKind, AppInstallation, InstallationStatus
from apps.studio_apps.services.app_audit import AppAudit
from apps.studio_apps.services.app_event_fanout import AppEventFanout
from apps.studio_apps.services.installation_snapshot import InstallationSnapshot

__all__ = ['AppLifecycle']


class AppLifecycle:
    """`by` is the admin who made the change. An update to a new version is audited only: its backend is started
    again on that version, which it sees for itself."""

    STATUS: ClassVar[dict[str, tuple[str, str]]] = {
        InstallationStatus.ACTIVE: (AppAuditAction.RESUMED, AppEventKind.RESUMED),
        InstallationStatus.SUSPENDED: (AppAuditAction.SUSPENDED, AppEventKind.SUSPENDED),
        InstallationStatus.REMOVED: (AppAuditAction.REMOVED, AppEventKind.REMOVED),
    }

    def __init__(self) -> None:
        self._audit = AppAudit()
        self._events = AppEventFanout()

    def published(self, installation: AppInstallation, by: Any, before: InstallationSnapshot) -> None:
        """Installed for the first time or again, or updated with another version, permissions or projects."""
        after = InstallationSnapshot.of(installation)
        if before.status in (None, InstallationStatus.REMOVED):
            data = {'version': after.version, 'granted': list(after.granted), **after.projects}
            self._tell(installation, by, AppAuditAction.INSTALLED, AppEventKind.INSTALLED, data)
            return
        if after.version != before.version:
            self._audit.changed(installation, AppAuditAction.UPDATED, by, {'from': before.version, 'to': after.version})
        if after.granted != before.granted:
            granted = {'granted': list(after.granted)}
            self._tell(installation, by, AppAuditAction.PERMISSIONS_CHANGED, AppEventKind.PERMISSIONS_APPROVED, granted)
        if after.projects != before.projects:
            self.projects_changed(installation, by)

    def status_changed(self, installation: AppInstallation, by: Any) -> None:
        action, kind = self.STATUS[installation.status]
        self._tell(installation, by, action, kind, {})

    def projects_changed(self, installation: AppInstallation, by: Any) -> None:
        projects = InstallationSnapshot.projects_of(installation)
        self._tell(installation, by, AppAuditAction.PROJECTS_CHANGED, AppEventKind.PROJECTS_CHANGED, projects)

    def _tell(self, installation: AppInstallation, by: Any, action: str, kind: str, data: dict[str, Any]) -> None:
        self._audit.changed(installation, action, by, data)
        self._events.lifecycle(installation, kind, data)
