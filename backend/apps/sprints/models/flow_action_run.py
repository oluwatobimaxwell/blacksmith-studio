"""`FlowActionRun` — one run of a Flow stage action, for a ticket's move: which stage ran it and when, what it does,
and how it went. A ticket's runs are its lifecycle, as a page shows it. An agent's run links to the chat it works in,
which streams the agent's own work. An agent's run stays running while the agent works, and finishes as its turn ends."""

from django.db import models

from apps.sprints.models.enums.flow_action_kind import FlowActionKind
from apps.sprints.models.enums.flow_action_run_status import FlowActionRunStatus
from apps.sprints.models.enums.flow_moment import FlowMoment
from apps.sprints.models.project_session import ProjectSession
from apps.sprints.models.task import Task, TaskStatus
from utils.models import BaseModel


class FlowActionRun(BaseModel):
    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='flow_action_runs')
    #: Whether the ticket was entering or leaving the stage whose action it is (`stage`).
    moment = models.CharField(max_length=8, choices=FlowMoment.choices)
    #: The move it ran for.
    from_status = models.CharField(max_length=16, choices=TaskStatus.choices)
    to_status = models.CharField(max_length=16, choices=TaskStatus.choices)
    #: The action's class name, its kind and its one line.
    action = models.CharField(max_length=100)
    kind = models.CharField(max_length=8, choices=FlowActionKind.choices)
    summary = models.CharField(max_length=300)
    #: The chat an agent action started or works in; None for every other kind.
    chat = models.ForeignKey(ProjectSession, on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    status = models.CharField(max_length=10, choices=FlowActionRunStatus.choices, default=FlowActionRunStatus.QUEUED)
    started_at = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    #: What went wrong, or what the action found to say, in a sentence for the person: never an internal error.
    message = models.TextField(blank=True, default='')
    #: The turn a waiting run waits for: its end settles the run, and no other turn's in the chat does.
    turn = models.ForeignKey('sprints.TaskRun', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    #: Waiting out a turn that is not its own: when that turn ends, the action runs again instead of settling.
    waits_out = models.BooleanField(default=False)
    #: Set while the chat's own agent is told how a stage agent's part ended: the status the run finishes with once it
    #: has replied. '' before then, and for every run no stage agent worked.
    report_status = models.CharField(max_length=10, choices=FlowActionRunStatus.choices, blank=True, default='')

    class Meta:
        ordering = ['created_at']
        indexes = [models.Index(fields=['task', 'created_at'])]

    @property
    def stage(self) -> str:
        return FlowMoment(self.moment).stage_of(self.from_status, self.to_status)

    def __str__(self) -> str:
        return f'{self.action} on {self.task_id}: {self.status}'
