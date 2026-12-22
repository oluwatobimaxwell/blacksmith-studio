"""`TaskRunTrail` — what a finished run did and said, step by step."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.sprints.models.task_run import TaskRun

__all__ = ['TaskRunTrail']


class TaskRunTrail(BaseModel):
    """A run's steps, kept once it ended. While it runs they live in Redis,
    which forgets them within hours; they are moved here as it ends, so the
    conversation still shows them later.

    Its own table rather than a column on the run: the runs are read all
    over the work flow, and none of those reads should carry the steps.
    """

    run = models.OneToOneField(TaskRun, on_delete=models.CASCADE, related_name='kept_trail')
    steps = models.JSONField(default=list)
    #: Each command's output, by its step's `ref`.
    outputs = models.JSONField(default=dict)
    #: The file each edit left, by its step's `ref`, in the shape GitHub gives one.
    files = models.JSONField(default=dict)
    #: What the steps showed in the chat as words, kept beside them for search to match on any database.
    text = models.TextField(blank=True, default='')

    def save(self, *args, **kwargs) -> None:
        from apps.sprints.services.task_work.visible_trail_text import VisibleTrailText

        self.text = VisibleTrailText.of(self.steps)
        update_fields = kwargs.get('update_fields')
        if update_fields is not None and 'steps' in update_fields:
            kwargs['update_fields'] = {*update_fields, 'text'}
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f'{len(self.steps)} steps of {self.run_id}'
