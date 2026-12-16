"""`LeftEnvironment` — an environment still to be taken off a server: one that moved to another infrastructure, or a
branch taken down."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

__all__ = ['LeftEnvironment']


class LeftEnvironment(BaseModel):
    """Sent to the server's runner until it says it is done; one offline or too old to do it is sent it again when it
    connects."""

    machine = models.ForeignKey('machines.Machine', on_delete=models.CASCADE, related_name='left_environments')
    #: The Compose project it ran as there.
    name = models.CharField(max_length=63)
    #: Its data goes with it, its volumes and its folder: a branch taken down, not an environment that moved.
    purge = models.BooleanField(default=False)

    class Meta:
        ordering = ['created_at']
        constraints = [models.UniqueConstraint(fields=['machine', 'name'], name='deployments_left_once_per_server')]
