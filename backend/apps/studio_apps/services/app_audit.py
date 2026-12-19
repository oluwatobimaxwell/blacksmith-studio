"""`AppAudit`: the one place an installed app's audit log is written and kept to its 180 days."""

from __future__ import annotations

from datetime import timedelta
from typing import Any, ClassVar

from django.utils import timezone

from apps.studio_apps.models import AppAuditEntry, AppAuditOutcome, AppInstallation
from apps.studio_apps.tokens.app_caller import AppCaller

__all__ = ['AppAudit']


class AppAudit:
    KEPT: ClassVar[timedelta] = timedelta(days=180)

    def called(
        self, caller: AppCaller, action: str, target: str, outcome: str, details: dict[str, Any] | None = None
    ) -> AppAuditEntry:
        """A call the app made as the person its token is for."""
        installation = caller.installation
        return AppAuditEntry.objects.create(
            installation=installation,
            app_version=installation.version,
            user=caller.user,
            project=caller.project,
            action=action,
            outcome=outcome,
            target=target[:200],
            details=details or {},
        )

    def changed(
        self, installation: AppInstallation, action: str, by: Any, details: dict[str, Any] | None = None
    ) -> AppAuditEntry:
        """Something done to the installation, by an admin or by Studio itself when `by` is none."""
        return AppAuditEntry.objects.create(
            installation=installation,
            app_version=installation.version,
            user=by,
            action=action,
            details=details or {},
        )

    @staticmethod
    def outcome_of(status_code: int) -> str:
        if status_code >= 500:
            return AppAuditOutcome.FAILED
        return AppAuditOutcome.REFUSED if status_code >= 400 else AppAuditOutcome.DONE

    def purge(self) -> int:
        deleted, _ = AppAuditEntry.objects.filter(created_at__lt=timezone.now() - self.KEPT).delete()
        return deleted
