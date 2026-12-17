"""`SecretFile` — the agent's secret, kept in its own volume so a restart stays joined."""

from __future__ import annotations

import os
from pathlib import Path

__all__ = ['SecretFile']


class SecretFile:
    def __init__(self, folder: Path) -> None:
        self._path = folder / 'secret'

    def read(self) -> str:
        return self._path.read_text().strip() if self._path.exists() else ''

    def write(self, secret: str) -> None:
        """Owner-only from the moment it exists, never readable by others in between."""
        self._path.parent.mkdir(parents=True, exist_ok=True)
        descriptor = os.open(self._path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(descriptor, 'w') as file:
            file.write(secret)
        self._path.chmod(0o600)

    def forget(self) -> None:
        self._path.unlink(missing_ok=True)
