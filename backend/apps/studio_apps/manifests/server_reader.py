"""`ServerReader` — checking a manifest's `server`, the backend Studio runs for the app."""

from __future__ import annotations

from collections.abc import Collection
from typing import Any, ClassVar

from apps.studio_apps.exceptions import AppRefused

__all__ = ['ServerReader']


class ServerReader:
    """Left out by an app with only screens. Given, it names a runtime Studio has and a file under `server/`."""

    RUNTIMES: ClassVar[tuple[str, ...]] = ('node22',)
    FOLDER: ClassVar[str] = 'server/'

    def read(self, server: Any, files: Collection[str]) -> None:
        if server is None:
            return
        if not isinstance(server, dict):
            raise AppRefused('The manifest\'s "server" must name its "runtime" and its "entry".')
        if server.get('runtime') not in self.RUNTIMES:
            raise AppRefused(f'The server\'s "runtime" must be one Studio runs: {", ".join(self.RUNTIMES)}.')
        entry = server.get('entry')
        if not isinstance(entry, str) or not entry.startswith(self.FOLDER):
            raise AppRefused(f'The server\'s "entry" must be a file under {self.FOLDER}, such as "server/index.js".')
        if entry not in files:
            raise AppRefused(f"The server's entry, {entry}, is not in the bundle.")
