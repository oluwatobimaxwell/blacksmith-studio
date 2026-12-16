"""`CodeNote` — a review comment on lines of the change, kept on the ticket until it is fixed."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.sprints.models.code_note_side import CodeNoteSide
from apps.sprints.models.design_note_state import DesignNoteState
from apps.sprints.models.task import Task

__all__ = ['CodeNote']


class CodeNote(BaseModel):
    """Anchored to the lines as they were when it was written: when the file moves on, it still says which lines it was
    about, and what they read. Moves through the same states as a design note."""

    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='code_notes', null=True, blank=True)
    #: Or the project session's, for a chat about no ticket: one of the two is set.
    session = models.ForeignKey(
        'sprints.ProjectSession', on_delete=models.CASCADE, related_name='code_notes', null=True, blank=True,
    )
    path = models.CharField(max_length=1000)
    start_line = models.PositiveIntegerField()
    end_line = models.PositiveIntegerField()
    side = models.CharField(max_length=3, choices=CodeNoteSide.choices, default=CodeNoteSide.NEW)
    #: The lines' text as the reviewer saw them.
    quote = models.TextField(blank=True, default='')
    text = models.TextField()
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name='+',
    )
    state = models.CharField(max_length=10, choices=DesignNoteState.choices, default=DesignNoteState.OPEN)
    #: Who last moved its state; null with `moved_at` set means the teammate did.
    moved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name='+',
    )
    moved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['path', 'start_line', 'created_at']
        indexes = [models.Index(fields=['task', 'state']), models.Index(fields=['session', 'state'])]

    def __str__(self) -> str:
        return f'{self.path}:{self.start_line}: {self.state}'
