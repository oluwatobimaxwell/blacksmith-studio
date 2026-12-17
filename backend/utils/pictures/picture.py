"""`Picture` — a picture's bytes and the type they are."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['Picture']


@dataclass(frozen=True)
class Picture:
    content: bytes
    content_type: str
