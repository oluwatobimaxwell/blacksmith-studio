"""`ServicePlacement` — the server a service of an environment runs on, with its data, across an infrastructure's
servers: one other than the main, or on its way to another."""

from __future__ import annotations

from django.db import models

from apps.machines.runner_reason import RunnerReason
from utils.models import BaseModel

__all__ = ['ServicePlacement']


class ServicePlacement(BaseModel):
    """Without one, a service with data runs on the main server. A server holding one cannot be removed."""

    environment = models.ForeignKey('deployments.Environment', on_delete=models.CASCADE, related_name='placements')
    #: Its name in the Compose file.
    service = models.CharField(max_length=100)
    #: Where it runs, with its volumes.
    machine = models.ForeignKey('machines.Machine', on_delete=models.CASCADE, related_name='placements')
    #: Where it is being moved to, while its volumes are copied there.
    moving_to = models.ForeignKey('machines.Machine', on_delete=models.SET_NULL, null=True, blank=True, related_name='+')
    #: Why the last move did not happen, in a sentence.
    error = models.CharField(max_length=RunnerReason.LENGTH, blank=True, default='')

    class Meta:
        ordering = ['service']
        constraints = [models.UniqueConstraint(fields=['environment', 'service'], name='deployments_one_placement_per_service')]

    def __str__(self) -> str:
        return f'ServicePlacement({self.service} on {self.machine_id})'
