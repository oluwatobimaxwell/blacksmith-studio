"""`PortAssignment` — a port on a server given to one service of one environment, in place of the one its Compose file
opens, so environments and branches on one server never ask for the same."""

from __future__ import annotations

from django.db import models

from utils.models import BaseModel

__all__ = ['PortAssignment']


class PortAssignment(BaseModel):
    """Kept across its environment's deploys, so its port stays the same; given back when the branch is taken down,
    and given again on another server when the environment moves."""

    environment = models.ForeignKey('deployments.Environment', on_delete=models.CASCADE, related_name='port_assignments')
    machine = models.ForeignKey('machines.Machine', on_delete=models.CASCADE, related_name='port_assignments')
    service = models.CharField(max_length=63)
    #: Inside the container: the Compose file's, kept.
    target = models.PositiveIntegerField()
    #: On the server: given.
    published = models.PositiveIntegerField()

    class Meta:
        ordering = ['created_at']
        constraints = [
            models.UniqueConstraint(fields=['environment', 'service', 'target'], name='deployments_one_port_per_service_port'),
            models.UniqueConstraint(fields=['machine', 'published'], name='deployments_port_given_once_per_server'),
        ]
