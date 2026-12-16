"""`TerminalSession` — a shell a person opened in one of a project's running containers, kept as a record of who opened
which and when."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

__all__ = ['TerminalSession']


class TerminalSession(BaseModel):
    project = models.ForeignKey('projects.Project', on_delete=models.CASCADE, related_name='terminal_sessions')
    deployment = models.ForeignKey('deployments.Deployment', on_delete=models.SET_NULL, null=True, related_name='terminal_sessions')
    machine = models.ForeignKey('machines.Machine', on_delete=models.SET_NULL, null=True, related_name='terminal_sessions')
    #: The container's name on its server, as the runtime listing gave it.
    container = models.CharField(max_length=128)
    opened_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='+')
    ended_at = models.DateTimeField(null=True, blank=True)
    #: How the shell ended, when it said; none when it was closed from here or never opened.
    exit_code = models.IntegerField(null=True, blank=True)
    #: Why it could not open, in a sentence.
    error = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['-created_at']
