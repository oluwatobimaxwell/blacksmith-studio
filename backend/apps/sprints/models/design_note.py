"""`DesignNote` — what a reviewer saw on the change's page, kept on the ticket until it is fixed."""

from __future__ import annotations

from django.conf import settings
from django.db import models
from django.db.models import Value

from utils.models import BaseModel

from apps.sprints.models.design_note_state import DesignNoteState
from apps.sprints.models.design_note_width import DesignNoteWidth
from apps.sprints.models.task import Task

__all__ = ['DesignNote']


class DesignNote(BaseModel):
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='design_notes', null=True, blank=True)
    #: Or the project session's, for a chat about no ticket: one of the two is set.
    session = models.ForeignKey(
        'sprints.ProjectSession', on_delete=models.CASCADE, related_name='design_notes', null=True, blank=True,
    )
    #: The page open in the studio's frame, or typed when the site opens in a tab of its own.
    page_url = models.URLField(max_length=2000, blank=True, default='')
    width = models.CharField(max_length=10, choices=DesignNoteWidth.choices, default=DesignNoteWidth.DESKTOP)
    text = models.TextField()
    #: The screenshot as it was pasted, which the drawing is redone on; bucket keys, '' without a picture.
    picture_source = models.FileField(max_length=512, blank=True, default='')
    #: The screenshot with the drawing burned in, as the note shows it; the source itself when nothing was drawn.
    picture = models.FileField(max_length=512, blank=True, default='')
    #: The drawing's layers, to open it again: `{width, height, shapes}` in the source's pixels.
    drawing = models.JSONField(default=dict, blank=True)
    #: The element it was picked from on the page, `{selector, text, width, height, component}`; empty when it was not.
    #: Empty in the database too, so a server still running the code from before the column saves notes all the same.
    element = models.JSONField(default=dict, db_default=Value({}, output_field=models.JSONField()), blank=True)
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
        ordering = ['created_at']
        indexes = [models.Index(fields=['task', 'state'])]

    def __str__(self) -> str:
        return f'{self.task_id}: {self.state}'
