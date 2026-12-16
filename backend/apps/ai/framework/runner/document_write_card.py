"""`DocumentWriteCard` — one part of a document (a sprint plan, a task, a doc) as a writing tool wrote it, for the page
beside the thread."""

from __future__ import annotations

from typing import Any

from django.utils import timezone

__all__ = ['DocumentWriteCard']


class DocumentWriteCard:
    """`written_at` lets the page tell a part written since it was last saved, which it puts in, from an older one in
    the thread's history, which it leaves alone."""

    def __call__(self, result: dict[str, Any]) -> dict[str, Any]:
        return {**(result.get('write') or {}), 'written_at': timezone.now().isoformat()}
