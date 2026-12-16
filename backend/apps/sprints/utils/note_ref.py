"""`NoteRef` — the short name a review note goes by in the chat and in the teammate's tools."""

from __future__ import annotations

from typing import Any

__all__ = ['NoteRef']


class NoteRef:
    """The start of its id: long enough to tell a ticket's notes apart, short enough to say."""

    LENGTH = 8

    @classmethod
    def of(cls, note: Any) -> str:
        return str(note.pk)[:cls.LENGTH]

    @classmethod
    def find(cls, notes: Any, ref: str) -> Any:
        """The one note among `notes` whose id starts with `ref`, at least `LENGTH` long; None when none or several do."""
        ref = ref.strip().lower()
        if len(ref) < cls.LENGTH:
            return None
        found = [note for note in notes if str(note.pk).startswith(ref)]
        return found[0] if len(found) == 1 else None
