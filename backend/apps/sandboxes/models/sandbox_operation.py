"""`SandboxOperation` — one piece of work, leasing one sandbox.

A lease rather than a foreign key on the operation's own model, for
two reasons. A review has no row of its own while it is running —
`ReviewRound` is written after it posts — so there is nothing to hang
a key from. And one container serves two operations, so "what did this
container do" is a question with more than one answer and belongs in a
table that can hold them.

An open lease (`ended_at` null) is what makes a sandbox busy. Nothing
stores busy as a state, because a state would have to be kept in step
with the thing it describes and this cannot fall out of step with it.
"""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

from apps.sandboxes.enums import OperationKind

__all__ = ['SandboxOperation']


class SandboxOperation(BaseModel):
    sandbox = models.ForeignKey(
        'sandboxes.Sandbox',
        on_delete=models.CASCADE,
        related_name='operations',
    )
    kind = models.CharField(max_length=16, choices=OperationKind.choices)
    #: What ran: a `TaskRun` id, a commit sha under review. A plain
    #: string rather than a generic relation, because nothing here
    #: dereferences it — it exists to be read by a person working out
    #: what a container was doing.
    ref_id = models.CharField(max_length=64, blank=True, default='')

    ended_at = models.DateTimeField(null=True, blank=True)
    #: Taken beside the container's own session (`SandboxService.share`): it holds the container up, but does not keep
    #: the chat's own work from claiming it.
    shared = models.BooleanField(default=False)

    class Meta:
        ordering = ['created_at']
        indexes = [models.Index(fields=['sandbox', 'ended_at'])]

    def __str__(self) -> str:
        return f'{self.kind} on {self.sandbox_id}'

    @property
    def is_open(self) -> bool:
        return self.ended_at is None
