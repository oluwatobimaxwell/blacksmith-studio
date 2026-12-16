"""`NotePayload` — a captured note as the agent reads it."""

from __future__ import annotations

from typing import Any

from utils.display_name import display_name

__all__ = ['NotePayload']


class NotePayload:
    @staticmethod
    def of(note) -> dict[str, Any]:
        """`created_by` is None for a note an agent or the system captured."""
        return {
            'id': str(note.id),
            'body': note.body,
            'intent': note.intent or None,
            'intent_display': note.get_intent_display() if note.intent else None,
            'state': note.state,
            'state_display': note.get_state_display(),
            'source': note.source,
            'created_by': display_name(note.created_by_user) if note.created_by_user else None,
            'task_code': note.task.code if note.task_id else None,
            'addressed_pr_number': note.addressed_pr_number,
            'created_at': note.created_at.isoformat() if note.created_at else None,
        }
