"""`CodebaseRevision` — a clone read at one commit, without checking it out."""

from __future__ import annotations

import subprocess
from pathlib import Path

__all__ = ['CodebaseRevision']

TIMEOUT_SECONDS = 10


class CodebaseRevision:
    """Read-only, so it runs where `/workspace` is mounted read-only."""

    def __init__(self, clone: Path) -> None:
        self._clone = clone

    def has_ref(self, ref: str) -> bool:
        """Whether the clone knows `ref` as a commit."""
        return bool(ref) and self._git('rev-parse', '--verify', '--quiet', f'{ref}^{{commit}}').returncode == 0

    def size(self, ref: str, path: str) -> int | None:
        """The bytes of the file at `path` at `ref`, or None when there is no such file."""
        result = self._git('cat-file', '-s', f'{ref}:{path}')
        return int(result.stdout) if result.returncode == 0 and result.stdout.strip().isdigit() else None

    def blob(self, ref: str, path: str) -> bytes | None:
        """The file at `path` at `ref`, or None when there is no such file."""
        result = self._git('cat-file', 'blob', f'{ref}:{path}')
        return result.stdout if result.returncode == 0 else None

    def _git(self, *args: str) -> subprocess.CompletedProcess[bytes]:
        # `safe.directory`, because the clone is written by the codebase
        # worker and may be owned by another user than the one reading it.
        return subprocess.run(
            ['git', '-c', f'safe.directory={self._clone}', '-C', str(self._clone), *args],
            capture_output=True,
            timeout=TIMEOUT_SECONDS,
            check=False,
        )
