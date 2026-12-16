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

    def __str__(self) -> str:
        return f'{len(self.steps)} steps of {self.run_id}'
