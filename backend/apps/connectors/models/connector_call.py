"""`ConnectorCall` — one tool call an agent made through a connector."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.connectors.enums import CallOutcome

__all__ = ['ConnectorCall']


class ConnectorCall(BaseModel):
    """Who called which tool, from which project, and how it went. Never what was sent or what came back: that shows
    in the chat's steps, private to the chat's owner."""

    connector = models.ForeignKey('connectors.Connector', on_delete=models.CASCADE, related_name='calls')
    project = models.ForeignKey('projects.Project', on_delete=models.CASCADE, related_name='connector_calls')
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='+')
    tool = models.CharField(max_length=200)
    outcome = models.CharField(max_length=16, choices=CallOutcome.choices)
    duration_ms = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['-created_at']
        indexes = [models.Index(fields=['connector', '-created_at'])]
