"""`ServerCommand` — a shell command a teammate asked to run on the project's server, run only once its person allows
it."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.deployments.enums import ServerCommandState

__all__ = ['ServerCommand']


class ServerCommand(BaseModel):
    project = models.ForeignKey('projects.Project', on_delete=models.CASCADE, related_name='server_commands')
    machine = models.ForeignKey('machines.Machine', on_delete=models.SET_NULL, null=True, related_name='commands')
    #: The chat it was asked in: a ticket's, or a project session's.
    task = models.ForeignKey('sprints.Task', on_delete=models.CASCADE, null=True, blank=True, related_name='server_commands')
    session = models.ForeignKey(
        'sprints.ProjectSession', on_delete=models.CASCADE, null=True, blank=True, related_name='server_commands',
    )
    command = models.TextField()
    #: The service it runs inside, on staging across several servers; empty to run beside the code.
    service = models.CharField(max_length=100, blank=True, default='')
    state = models.CharField(max_length=16, choices=ServerCommandState.choices, default=ServerCommandState.WAITING)
    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='+',
    )
    decided_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    decided_at = models.DateTimeField(null=True, blank=True)
    #: What it printed, secrets masked.
    output = models.TextField(blank=True, default='')
    exit_code = models.IntegerField(null=True, blank=True)
    #: Why it could not run or did not finish, in a sentence.
    error = models.TextField(blank=True, default='')
    finished_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        # The minute's sweep: those still waiting past their answer time, and those running past their run time.
        indexes = [
            models.Index(fields=['state', 'created_at'], name='server_command_state_asked'),
            models.Index(fields=['state', 'decided_at'], name='server_command_state_decided'),
        ]

    def __str__(self) -> str:
        return f'ServerCommand({self.state}: {self.command[:40]})'
