"""`ReviewNotes` — what design notes and review comments share: listing a ticket's or a project session's, finding one
by its ref, and moving it from open to resolved."""

from __future__ import annotations

from typing import Any, Iterable

from django.utils import timezone

from apps.sprints.models import DesignNoteState
from apps.sprints.utils.note_ref import NoteRef
from apps.sprints.utils.subject_ids import is_open, subject_of
from apps.sprints.services.exceptions import TaskMutationError

__all__ = ['ReviewNotes']


class ReviewNotes:
    """Each kind names its notes on the ticket (`RELATED`), what one is called (`NOUN`, `PLURAL`), and says it changed
    (`_announce`). The reviewer reopens or resolves a note; the teammate says it pushed the fix, or resolves it."""

    RELATED = ''
    NOUN = 'note'
    PLURAL = 'notes'
    REVIEWER_MOVES = frozenset({DesignNoteState.OPEN, DesignNoteState.RESOLVED})
    TEAMMATE_MOVES = frozenset({DesignNoteState.ADDRESSED, DesignNoteState.RESOLVED})

    def notes(self, subject: Any) -> Iterable[Any]:
        return getattr(subject, self.RELATED).select_related('author', 'moved_by')

    def unresolved(self, subject: Any) -> Iterable[Any]:
        return self.notes(subject).exclude(state=DesignNoteState.RESOLVED)

    @classmethod
    def find(cls, subject: Any, ref: str) -> Any:
        """The ticket's or the session's note `ref` names; None when none or several do."""
        return NoteRef.find(getattr(subject, cls.RELATED).all(), ref)

    def move_as_reviewer(self, note: Any, *, state: str, user) -> Any:
        if state not in self.REVIEWER_MOVES:
            raise TaskMutationError(f'A reviewer reopens a {self.NOUN} or resolves it.')
        return self._move(note, state=state, user=user)

    def move_as_teammate(self, note: Any, *, state: str) -> Any:
        if state not in self.TEAMMATE_MOVES:
            raise TaskMutationError(f'Mark the {self.NOUN} `addressed` once the fix is pushed, or `resolved`.')
        return self._move(note, state=state, user=None)

    def _move(self, note: Any, *, state: str, user) -> Any:
        self._ensure_open(subject_of(note))
        note.state = state
        note.moved_by = user
        note.moved_at = timezone.now()
        note.save(update_fields=['state', 'moved_by', 'moved_at', 'updated_at'])
        self._announce(subject_of(note))
        return note

    @classmethod
    def _ensure_open(cls, subject: Any) -> None:
        if not is_open(subject):
            raise TaskMutationError(f'This work is closed, so its {cls.PLURAL} are as they stand.')

    @staticmethod
    def _announce(subject: Any) -> None:
        raise NotImplementedError
