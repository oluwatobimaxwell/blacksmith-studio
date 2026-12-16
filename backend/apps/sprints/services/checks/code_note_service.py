"""`CodeNoteService` — review comments on lines of a ticket's or a project session's change, and moving them from open
to resolved."""

from __future__ import annotations

from typing import Any

from django.db import transaction

from apps.sprints.models import CodeNote, CodeNoteSide
from apps.sprints.utils.note_ref import NoteRef
from apps.sprints.utils.subject_ids import runs_of, subject_of
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.checks.review_notes import ReviewNotes

__all__ = ['CodeNoteService']


class CodeNoteService(ReviewNotes):
    """Anyone who can see the work comments on it. The comment's author, the work's owner or whoever manages the project
    reopens or resolves a comment; the teammate says it pushed the fix, or resolves it outright."""

    RELATED = 'code_notes'
    NOUN = 'comment'
    PLURAL = 'review comments'

    @staticmethod
    def as_words(note: CodeNote) -> str:
        """A comment as the teammate reads it: its ref to mark it by, the lines it is on as they read then, and what to
        change."""
        lines = f'line {note.start_line}' if note.start_line == note.end_line else f'lines {note.start_line}-{note.end_line}'
        side = ', on lines the change removed' if note.side == CodeNoteSide.OLD else ''
        quoted = f'\n```\n{note.quote}\n```' if note.quote else ''
        return f'Comment {NoteRef.of(note)} ({note.state}), on {note.path} {lines}{side}:{quoted}\n{note.text}'

    def write(
        self, subject: Any, *, user, path: str, start_line: int, end_line: int, text: str,
        side: str = CodeNoteSide.NEW, quote: str = '',
    ) -> CodeNote:
        self._ensure_open(subject)
        text, path = text.strip(), path.strip()
        if not text:
            raise TaskMutationError('Say what to change, or ask about the lines.')
        if not path:
            raise TaskMutationError('A comment is on a file of the change.')
        if start_line < 1 or end_line < start_line:
            raise TaskMutationError('Those lines are not in the file.')
        note = CodeNote.objects.create(
            **runs_of(subject), author=user, path=path, start_line=start_line, end_line=end_line, side=side,
            quote=quote, text=text,
        )
        self._announce(subject)
        return note

    @staticmethod
    def may_move(user, note: CodeNote, *, decides: bool | None = None) -> bool:
        """Its author, the work's owner, or whoever manages the project. `decides`, when known, says whether the user
        decides for the work, so a list of comments asks once."""
        from apps.sprints.services.tasks.task_ownership import TaskOwnership

        if note.author_id == user.pk:
            return True
        return decides if decides is not None else TaskOwnership.may_decide(user, subject_of(note))

    @staticmethod
    def _announce(subject: Any) -> None:
        from apps.sprints.services.live import TaskLive

        transaction.on_commit(lambda: TaskLive().publish_code_review(subject))
