"""`TaskPush` — one push of a ticket's work to its branch, a reply at a time.

A run of the chat carries on across many replies, and its own `commit_sha`
only ever holds the last; this keeps each one with where the branch stood
before it, so the studio can show what any one reply changed and undo it.
"""

from django.db import models

from utils.models import BaseModel

from apps.sprints.models.task import Task
from apps.sprints.models.task_run import TaskRun


class TaskPush(BaseModel):
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='pushes', null=True, blank=True)
    #: Or the project session's, for a chat about no ticket: one of the two is set.
    session = models.ForeignKey(
        'sprints.ProjectSession', on_delete=models.CASCADE, related_name='pushes', null=True, blank=True,
    )
    run = models.ForeignKey(TaskRun, on_delete=models.SET_NULL, null=True, blank=True, related_name='pushes')
    branch = models.CharField(max_length=200)
    commit_sha = models.CharField(max_length=40)
    #: Where the branch stood before this push; empty for its first, which
    #: started from the default branch.
    before_sha = models.CharField(max_length=40, blank=True, default='')

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['task', '-created_at'])]

    def __str__(self) -> str:
        return f'{self.branch}@{self.commit_sha[:7]}'
