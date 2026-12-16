"""`TranscriptStore` — session transcripts, as objects in storage."""

from __future__ import annotations

import json
from typing import Any

from django.core.files.base import ContentFile
from django.core.files.storage import Storage, default_storage

__all__ = ['TranscriptStore']

PREFIX = 'agent-sessions'


class TranscriptStore:
    """A session is a folder of JSONL pieces, one per run, named by when the
    run started so they sort in order. Before each run they are merged into
    one, so the sandbox reads a single object and the folder never holds
    more than the merge and the run after it.

    A run's piece is named `<stamp>-1`, and the merge it starts from
    `<stamp>-0`, so the run's own entries always sort after what it read."""

    def __init__(self, storage: Storage | None = None) -> None:
        self._storage = storage or default_storage

    @classmethod
    def run_piece(cls, session_id: str, stamp: str) -> str:
        return cls._key(session_id, stamp, 1)

    def merged(self, session_id: str, stamp: str) -> str | None:
        """The key of the whole transcript as one object; None for a session
        never written."""
        pieces = self._pieces(session_id)
        if len(pieces) <= 1:
            return pieces[0] if pieces else None
        key = self._key(session_id, stamp, 0)
        entries = self._unique([entry for piece in pieces for entry in self._read(piece)])
        # Written before the pieces go: a merge cut short leaves repeats,
        # which the next merge drops, rather than a gap.
        self._storage.save(key, ContentFile(self._lines(entries)))
        for piece in pieces:
            self._storage.delete(piece)
        return key

    def exists(self, session_id: str) -> bool:
        """Whether anything of the session has been kept, for a run to carry on."""
        return bool(self._pieces(session_id))

    def _pieces(self, session_id: str) -> list[str]:
        folder = self._folder(session_id)
        try:
            _, files = self._storage.listdir(folder)
        except FileNotFoundError:
            return []
        return sorted(f'{folder}/{name}' for name in files if name.endswith('.jsonl'))

    def _read(self, key: str) -> list[dict[str, Any]]:
        with self._storage.open(key, 'rb') as handle:
            return [json.loads(line) for line in handle.read().splitlines() if line.strip()]

    @staticmethod
    def _unique(entries: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Without repeats. Entries with no `uuid` (titles, tags) are kept as
        they are."""
        seen: set[str] = set()
        kept = []
        for entry in entries:
            key = entry.get('uuid')
            if key and key in seen:
                continue
            if key:
                seen.add(key)
            kept.append(entry)
        return kept

    @staticmethod
    def _folder(session_id: str) -> str:
        return f'{PREFIX}/{session_id}'

    @classmethod
    def _key(cls, session_id: str, stamp: str, part: int) -> str:
        return f'{cls._folder(session_id)}/{stamp}-{part}.jsonl'

    @staticmethod
    def _lines(entries: list[dict[str, Any]]) -> bytes:
        return ''.join(json.dumps(entry, separators=(',', ':')) + '\n' for entry in entries).encode()
