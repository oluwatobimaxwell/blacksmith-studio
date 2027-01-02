"""`StageQueueEntry` — a Flow ticket waiting for room in a stage: the move that was asked, who asked it, and where the
wait ended. Each stage's queue is its entries still waiting (`StageQueue`)."""

from django.conf import settings
from django.db import models

from apps.sprints.models.enums.stage_queue_drop import StageQueueDrop
from apps.sprints.models.enums.stage_queue_state import StageQueueState
from apps.sprints.models.task import Task, TaskStatus
from utils.models import BaseModel

__all__ = ['StageQueueEntry']


class StageQueueEntry(BaseModel):
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='stage_queue_entries')
    #: The stage it waits to enter, and the one it was in when the move was asked.
    stage = models.CharField(max_length=16, choices=TaskStatus.choices)
    from_status = models.CharField(max_length=16, choices=TaskStatus.choices)
    #: Who asked for the move: a person, or the agent taking a turn for them. The move is made as them when it is let in.
    asked_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name='+',
    )
    agent_slug = models.CharField(max_length=64, blank=True, default='')
    #: Flow's own move (`force`): sent back by a review or a failed test case, or carried on by a check passing.
    forced = models.BooleanField(default=False)
    #: The draft part (`FlowDraftPart`) whose approval asked for the move, or '': it waits only while the project still
    #: moves a ticket on once that part is approved, and the part is still approved.
    approved_part = models.CharField(max_length=16, blank=True, default='')
    state = models.CharField(max_length=10, choices=StageQueueState.choices, default=StageQueueState.WAITING)
    dropped_because = models.CharField(max_length=10, choices=StageQueueDrop.choices, blank=True, default='')
    #: Why a rule refused it when its turn came, in a sentence for the person.
    said = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['created_at']
        indexes = [models.Index(fields=['stage', 'state'])]
        constraints = [
            models.UniqueConstraint(
                fields=['task'], condition=models.Q(state='waiting'), name='sprints_one_waiting_stage_queue_entry',
            ),
        ]
