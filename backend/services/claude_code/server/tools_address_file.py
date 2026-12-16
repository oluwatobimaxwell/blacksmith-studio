"""`ToolsAddressFile` — where the session's `gh` finds the backend to ask for a fresh GitHub token.

A file under the sandbox user's home, readable by it alone, rather than the CLI's environment, which every command
the agent runs can print. `bin/gh` reads it on every run; `CommandGuard` refuses reading it back.
"""
from __future__ import annotations

import os
from pathlib import Path

__all__ = ['ToolsAddressFile']


class ToolsAddressFile:
    #: Also named in `bin/gh`.
    PATH = Path(os.environ.get('HOME') or '/tmp') / '.blacksmith' / 'tools-address'

    def __init__(self, path: Path | None = None) -> None:
        self._path = path or self.PATH

    def write(self, address: str) -> None:
        """Replace it in one step, readable by its owner only, so `gh` never reads half of one."""
        self._path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        partial = self._path.with_suffix('.partial')
        fd = os.open(partial, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, 'w') as handle:
            handle.write(address)
        os.replace(partial, self._path)
