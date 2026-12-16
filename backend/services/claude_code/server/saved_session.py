"""`SavedSession` — the copy of a session this container keeps on disk."""
from __future__ import annotations

from pathlib import Path

__all__ = ['SavedSession']


class SavedSession:
    """The CLI writes each session's transcript under the home directory, one
    folder per working directory, and refuses to start a session whose id
    it already holds there."""

    def __init__(self, home: Path | None = None) -> None:
        self._projects = (home or Path.home()) / '.claude' / 'projects'

    def forget(self, session_id: str) -> None:
        """Remove the local copy of a session the bucket never received, so
        the session can start again under its own id. `session_id` is a
        grant's, already checked to be a UUID."""
        for copy in self._projects.glob(f'*/{session_id}.jsonl'):
            copy.unlink(missing_ok=True)
