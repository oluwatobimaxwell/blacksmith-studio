"""`SecretFile` — the agent's secret, kept in its own volume so a restart stays joined."""

from __future__ import annotations

from pathlib import Path

__all__ = ['SecretFile']


class SecretFile:
    def __init__(self, folder: Path) -> None:
        self._path = folder / 'secret'

    def read(self) -> str:
        return self._path.read_text().strip() if self._path.exists() else ''

    def write(self, secret: str) -> None:
        self._path.parent.mkdir(parents=True, exist_ok=True)
        self._path.write_text(secret)
        self._path.chmod(0o600)

    def forget(self) -> None:
        self._path.unlink(missing_ok=True)
