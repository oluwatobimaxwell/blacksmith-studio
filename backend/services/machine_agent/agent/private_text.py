"""`PrivateText` — text written to a file only its owner, root, can read, from the moment it exists."""

from __future__ import annotations

import os
from pathlib import Path

__all__ = ['PrivateText']


class PrivateText:
    @staticmethod
    def write(path: Path, text: str) -> None:
        """Created readable by root alone rather than made so after, so nothing reads it in between."""
        descriptor = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(descriptor, 'w') as file:
            file.write(text)
        os.chmod(path, 0o600)
