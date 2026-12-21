"""`DevScreenFiles` — a dev install's screen files, fetched from its CLI, whose dev server serves the developer's `ui/`
as it is now."""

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
    #: What the dev server needs of the frame's request: Vite serves a stylesheet a page links as CSS, and one a
    #: script imports as a module, by these.
    PASSED: ClassVar[tuple[str, ...]] = ('Accept', 'Sec-Fetch-Dest')

    @staticmethod
    def live_backend(version: AppVersion) -> AppBackend | None:
        """The dev install's connection to its CLI while it runs; its endpoint is the tunnel's channel."""
        return AppBackend.objects.filter(DevLease().live(), version=version).first()

    def fetch(self, version: AppVersion, file: str, headers: dict[str, str]) -> AppServerAnswer | None:
        """`file` with any query the frame asked with, and those of its headers the dev server reads. None while its
        CLI is not running, or does not answer."""
        backend = self.live_backend(version)
        if backend is None:
            return None
        try:
            return TunnelBackendLink(TunnelTarget.SCREEN).send(
                backend,
                BackendRequest(
                    method='GET',
                    path=file,
                    timeout=self.TIMEOUT_SECONDS,
                    headers={name: headers[name] for name in self.PASSED if headers.get(name)},
                ),
            )
        except (AppServerUnreached, AppServerTooLarge):
            return None
