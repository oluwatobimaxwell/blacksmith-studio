"""`EnvFile` — an environment's variables, where Docker Compose reads them."""

from __future__ import annotations

from pathlib import Path

from services.machine_agent.agent.private_text import PrivateText

__all__ = ['EnvFile']


class EnvFile:
    """The `.env` beside the Compose file. One the repository has is kept first, so ours win where both set a key.
    Readable by root alone, and taken away once the containers are up: they keep their values."""

    def __init__(self, folder: Path) -> None:
        self.path = folder / '.env'

    def write(self, variables: dict[str, str]) -> None:
        theirs = self.path.read_text() if self.path.is_file() else ''
        ours = ''.join(f'{key}={self.quoted(value)}\n' for key, value in variables.items())
        PrivateText.write(self.path, theirs + ('\n' if theirs and not theirs.endswith('\n') else '') + ours)

    def remove(self) -> None:
        self.path.unlink(missing_ok=True)

    @staticmethod
    def quoted(value: str) -> str:
        """Single quotes keep a value as it is: no `$` read as another variable. One holding a single quote is double
        quoted, with what Compose reads inside them escaped."""
        if "'" not in value:
            return f"'{value}'"
        escaped = value.replace('\\', '\\\\').replace('"', '\\"').replace('$', '$$').replace('\n', '\\n')
        return f'"{escaped}"'
