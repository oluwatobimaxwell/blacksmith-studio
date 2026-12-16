"""`DesignNoteService` — the notes a design review leaves on a ticket or a project session, their pictures, and moving them from open to
resolved."""

from __future__ import annotations

import logging
from typing import Any

from django.core.files.storage import default_storage
from django.db import transaction

from apps.sprints.models import DesignNote, DesignNoteWidth, Task, TaskMessageAttachment
from apps.sprints.utils.subject_ids import runs_of, subject_of
from apps.sprints.utils.design_drawing import DesignDrawing
from apps.sprints.utils.note_ref import NoteRef
from apps.sprints.services.checks.design_review_service import DesignReviewService
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.checks.review_notes import ReviewNotes

__all__ = ['DesignNoteService']

logger = logging.getLogger(__name__)


class DesignNoteService(ReviewNotes):
    RELATED = 'design_notes'
    PLURAL = 'design notes'

    @classmethod
    def as_words(cls, note: DesignNote) -> str:
        """A note as the teammate reads it: its ref to mark it by, where it was seen, its picture, and what to fix."""
        where = note.page_url or 'no address given'
        picture = f', picture {cls.picture_name(note)}' if note.picture else ''
        head = f'Note {NoteRef.of(note)} ({note.state}), on {where} at {note.get_width_display().lower()} width{picture}'
        return f'{head}{cls.element_words(note.element)}:\n{note.text}'

    @staticmethod
    def element_words(element: dict) -> str:
        """Where the note's element is, for the teammate to find it in the code: its selector, the component that drew
        it when known, its text and size; nothing when the note was not picked from an element."""
        if not element.get('selector'):
            return ''
        parts = [f"element `{element['selector']}`"]
        if element.get('component'):
            parts.append(f"in <{element['component']}>")
        if element.get('text'):
            parts.append(f"reading \"{element['text']}\"")
        parts.append(f"{element.get('width', 0)}×{element.get('height', 0)} px")
        return ', ' + ' '.join(parts)

    @classmethod
    def picture_name(cls, note: DesignNote) -> str:
        """What a note's picture is called when it goes to the teammate: by its ref, so the note and its picture
        match."""
        return f'design-note-{NoteRef.of(note)}.png'

    def attachments(self, task: Task, message, note_ids) -> list[TaskMessageAttachment]:
        """The pictures of the notes a chat message passes on, as its attachments. They point at the stored picture
        itself rather than a copy. Notes without a picture send their words alone."""
        wanted = [str(note_id) for note_id in note_ids]
        notes = {str(note.pk): note for note in task.design_notes.filter(pk__in=wanted)}
        if len(notes) != len(set(wanted)):
            raise TaskMutationError('One of the design notes is not on this work.')
        return [
            TaskMessageAttachment(
                message=message, file=note.picture.name, original_name=self.picture_name(note),
                content_type='image/png', size=self._stored_size(note.picture.name),
            )
            for note in (notes[note_id] for note_id in dict.fromkeys(wanted))
            if note.picture
        ]

    def write(
        self, task: Task, *, user, text: str, page_url: str = '', width: str = DesignNoteWidth.DESKTOP,
        source_upload_id: Any = None, picture_upload_id: Any = None, drawing: dict | None = None, element: dict | None = None,
    ) -> DesignNote:
        """A note, and the screenshot with it if any: as pasted, and with the drawing burned in when one was made; and
        the element it was picked from, when it was."""
        self._ensure_reviewable(task)
        text = text.strip()
        if not text:
            raise TaskMutationError('Say what you saw, so it can be fixed.')
        if picture_upload_id and not source_upload_id:
            raise TaskMutationError('A drawing needs the screenshot it was drawn on.')
        if picture_upload_id:
            self._ensure_drawing(drawing)
        with transaction.atomic():
            note = DesignNote(
                **runs_of(task), author=user, text=text, page_url=page_url.strip(), width=width, element=dict(element or {}),
            )
            if source_upload_id:
                ids = [source_upload_id, *([picture_upload_id] if picture_upload_id else [])]
                source, *drawn = self._take(task, user, ids)
                note.picture_source = source.key
                note.picture = drawn[0].key if drawn else source.key
                note.drawing = drawing if drawn else {}
            note.save()
        self._announce(task)
        return note

    def redraw(self, note: DesignNote, *, user, picture_upload_id: Any, drawing: dict) -> DesignNote:
        """The note's screenshot drawn on again: the new picture and its layers take the old ones' place."""
        self._ensure_reviewable(subject_of(note))
        if not note.picture_source:
            raise TaskMutationError('This note has no screenshot to draw on.')
        self._ensure_drawing(drawing)
        replaced = note.picture.name
        with transaction.atomic():
            [picture] = self._take(subject_of(note), user, [picture_upload_id])
            note.picture = picture.key
            note.drawing = drawing
            note.save(update_fields=['picture', 'drawing', 'updated_at'])
            transaction.on_commit(lambda: self._forget(replaced, keep=note.picture_source.name))
        self._announce(subject_of(note))
        return note

    @staticmethod
    def _forget(name: str, *, keep: str) -> None:
        """A replaced picture, deleted from the bucket unless it is the screenshot itself or a chat message still
        shows it. Best-effort: a file left behind costs a little storage, nothing else."""
        if not name or name == keep or TaskMessageAttachment.objects.filter(file=name).exists():
            return
        try:
            default_storage.delete(name)
        except Exception:  # noqa: BLE001
            logger.warning('design notes: could not delete the replaced picture %s', name, exc_info=True)

    @staticmethod
    def _stored_size(name: str) -> int:
        try:
            return default_storage.size(name)
        except Exception:  # noqa: BLE001
            return 0

    @staticmethod
    def _take(task: Task, user, upload_ids: list) -> list:
        from apps.uploads.enums import UploadPurpose

        from apps.sprints.services.chats.ticket_uploads import TicketUploads

        return TicketUploads.take(user=user, purpose=UploadPurpose.DESIGN_REVIEW, owner_id=task.pk, upload_ids=upload_ids)

    @staticmethod
    def _ensure_drawing(drawing: Any) -> None:
        refusal = DesignDrawing.refusal(drawing)
        if refusal:
            raise TaskMutationError(refusal)

    @classmethod
    def _ensure_reviewable(cls, task: Task) -> None:
        cls._ensure_open(task)
        if not DesignReviewService.applies(task):
            raise TaskMutationError(
                'This ticket does not go through design review.' if isinstance(task, Task)
                else 'This project does not review design.',
            )

    @staticmethod
    def _announce(task: Task) -> None:
        from apps.sprints.services.live import TaskLive

        transaction.on_commit(lambda: TaskLive().publish_design_review(task))
