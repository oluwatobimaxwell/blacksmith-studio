"""`DevScreenSockets` — where a dev install's screen websocket is relayed: its CLI's connection."""

from __future__ import annotations

from apps.studio_apps.models import AppVersion
from apps.studio_apps.services.app_hosting import AppHosting
from apps.studio_apps.services.dev_screen_files import DevScreenFiles

__all__ = ['DevScreenSockets']


class DevScreenSockets:
    def channel_of(self, host: str, version: str) -> str:
        """The channel of the CLI's connection serving the dev install on `host` at `version`; '' for an origin that
        is not a running dev install's, as a published version's has no dev server."""
        served = AppVersion.served(AppHosting.label_of(host), version)
        if served is None or not served.app.is_in_development:
            return ''
        backend = DevScreenFiles.live_backend(served)
        return backend.endpoint if backend else ''
