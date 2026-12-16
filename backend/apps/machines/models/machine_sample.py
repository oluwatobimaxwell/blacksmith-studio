"""`MachineSample` — how busy a machine was at one moment, kept a while for its graphs."""

from __future__ import annotations

from django.db import models

__all__ = ['MachineSample']


class MachineSample(models.Model):
    """At most one a minute from its agent's reports, each share out of 100. Kept a week."""

    machine = models.ForeignKey('machines.Machine', on_delete=models.CASCADE, related_name='samples')
    taken_at = models.DateTimeField()
    cpu = models.FloatField(null=True)
    memory = models.FloatField(null=True)
    disk = models.FloatField(null=True)
    containers = models.PositiveIntegerField(null=True)

    class Meta:
        ordering = ['taken_at']
        indexes = [models.Index(fields=['machine', 'taken_at'])]

    def __str__(self) -> str:
        return f'{self.machine_id} at {self.taken_at:%Y-%m-%d %H:%M}'
