"""`AgentProposal` — changes the agent asks to make to the project's environments or servers, made only once someone
who may make them confirms: one card in the chat, holding one change or a whole setup."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.deployments.enums import ProposalState

__all__ = ['AgentProposal']


class AgentProposal(BaseModel):
    project = models.ForeignKey('projects.Project', on_delete=models.CASCADE, related_name='agent_proposals')
    #: The chat it was asked in: a ticket's, or a project session's.
    task = models.ForeignKey('sprints.Task', on_delete=models.CASCADE, null=True, blank=True, related_name='agent_proposals')
    session = models.ForeignKey('sprints.ProjectSession', on_delete=models.CASCADE, null=True, blank=True, related_name='agent_proposals')
    #: The turn it was asked in, which draws its card.
    run = models.ForeignKey('sprints.TaskRun', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    title = models.CharField(max_length=200)
    #: Why the agent asks, in its words.
    why = models.TextField(blank=True, default='')
    #: Each change, `{'kind': ProposalChangeKind, …its arguments, 'summary': what it does in words}`, made in order.
    changes = models.JSONField(default=list)
    state = models.CharField(max_length=16, choices=ProposalState.choices, default=ProposalState.WAITING)
    requested_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    decided_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    decided_at = models.DateTimeField(null=True, blank=True)
    #: What came of each change, in words, once confirmed.
    result = models.TextField(blank=True, default='')
    #: The deploy a confirmed deploy started, for the agent to watch.
    deployment = models.ForeignKey('deployments.Deployment', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['state', 'created_at'], name='agent_proposal_state_asked')]

    def __str__(self) -> str:
        return f'AgentProposal({self.state}: {self.title[:40]})'
