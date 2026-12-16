"""`StoredFile` — a file an artifact keeps in the bucket: where it is, what it is, and its text."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['StoredFile']


@dataclass(frozen=True)
class StoredFile:
    key: str
    name: str
    size: int
    #: What the file is, as the document records it; the bucket keeps it as plain text so it never runs on its own.
    content_type: str
    text: str
