"""`DevScreenFiles` — a dev install's screen files, fetched from its CLI, which serves the developer's `ui/` as it is now."""

from __future__ import annotations

from typing import ClassVar

from apps.studio_apps.models import AppBackend, AppVersion, TunnelTarget
from apps.studio_apps.proxying import (
    AppServerAnswer,
    AppServerTooLarge,
    AppServerUnreached,
    BackendRequest,
    TunnelBackendLink,
)
from apps.studio_apps.tunnel.dev_lease import DevLease

__all__ = ['DevScreenFiles']


class DevScreenFiles:
    TIMEOUT_SECONDS: ClassVar[int] = 15

    def fetch(self, version: AppVersion, file: str) -> AppServerAnswer | None:
        """None while its CLI is not running, or does not answer."""
        backend = AppBackend.objects.filter(DevLease().live(), version=version).first()
        if backend is None:
            return None
        try:
            return TunnelBackendLink(TunnelTarget.SCREEN).send(
                backend, BackendRequest(method='GET', path=file, timeout=self.TIMEOUT_SECONDS)
            )
        except (AppServerUnreached, AppServerTooLarge):
            return None
